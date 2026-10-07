# AWOP-09-19-C19-R9: Current MapのEvidenceを仕様チャットへ接続

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/03-request-contract.md §6.1、requirements/08-maps.md §13、利用者のMap Evidence接続依頼
- Group Branch：coordination/initial-analysis-progress-20261006
- 依存：AWOP-09-19-C19-R7（DONE）

## 目的

仕様チャットのSupervisorが、現在Mapの実在するEvidenceのIDと安全な解析情報を参照して契約案を生成できるようにする。

## 対象外

Impact解析UI、Map表示、新規Evidence作成、Map/Taskの自動更新、一般状態管理、DB Migration、過去の失敗結果の書換え。

## 受け入れ条件

- [x] 同じProject・Restore Generation・許可RepositoryのCURRENT MapとCONFIRMED初期解析EvidenceだけがAI入力へ渡る。
- [x] AIに実在するIDだけを使うことを指示し、契約案の架空IDをparserとServerが拒否する。Evidenceなし・参照不要は空配列で作成できる。
- [x] Project越境、失効Binding、旧Map、Evidence変更/削除、Generation変更を安全に扱い、Context snapshot fenceとServerの実参照検証を維持する。
- [x] Protocol、Control Plane、Runnerの局所検証と、隔離awop_testの実Context→契約保存→承認待ちの結合・拒否検証が成功する。

## 子Ticket

- [P](./AWOP-09-19-C19-R9-P-evidence-context-contract.md)：Protocolの型・parser。
- [C](./AWOP-09-19-C19-R9-C-map-evidence-projection.md)：Control Planeの読取とIngress。P後。
- [R](./AWOP-09-19-C19-R9-R-evidence-provider-input.md)：RunnerのAI指示・出力検証。P後。

## 実装と受入

既存dirty ScopeはR6/R7/R8の受入済み基準差分であり、上書きしない。Protocol完成後にCoordinatorが対象BuildだけをConsumerのローカル依存へ反映する。公開SHAとlockfileは変更しない。最後に局所差分・同一Snapshot Evidenceを受入し、既存の隔離DB bootstrapを使用する。利用者の訂正により、通常Control Planeへの反映、配布候補準備、Installed Runner更新と反映確認も親の完了条件に含む。Source成功だけでは完了としない。

## 固定する契約

Request Intake Context version 2へavailableEvidenceを必須追加する。既存version 1は従来形の読取を維持し、Evidenceが供給されたと捏造しない。新規Server入力はversion 2で生成する。各項目はevidenceId、repositoryId、mapVersionId、mapVersionNumber、baseCommitSha、analyzedPathCount、unconfirmedItemCountの7項目だけ。IDは既存のopaque identifier、Map番号は正整数、Commitは40桁hex、件数は非負整数。最大128件、重複evidenceIdと許可Repository外を拒否する。安全な解析概要はこの固定Metadataから伝え、safeSummary丸ごと・Raw Log・ソース・Credentialを渡さない。version 2のCONTRACT_DRAFT.evidenceRefsはavailableEvidenceのIDの部分集合だけを許可し、空配列は許可する。既存Task Contract schemaは変更しない。

## 共通制約

利用者は2026-10-07にMap作成済みEvidenceを仕様チャットへ渡す修正を依頼した。既存Group Branch coordination/initial-analysis-progress-20261006を継続し、DONEのR6/R7/R8差分を基準入力として保持する。Commit・Push、外部AI/GitHub接続、過去の実会話の再送は行わない。利用者はローカル反映とInstalled更新を依頼した。Appleへの新成果物送信は具体的候補を準備した後、対象と送信範囲の明示許可を得る。製品Sourceは所有Repositoryのみで変更する。

## Coordinator統合検証

Protocol PとRunner Rは受入済み。Control Plane Cのattempt-07に対してCoordinatorの隔離実DB結合検証48件がすべて成功し、失敗・skipなし。詳細は子Cの検証記録を参照する。

統合差分を読み取り専用で構造レビューした。既存Context生成とIngressの両方で同じMap Evidence投影を用い、固定7項目のみを供給する。Current Map初期解析の例外はCONTRACT_DRAFTのserver-owned参照確認に限定し、認可・Generation・Snapshot fence・Task/Execution境界を維持する。不要なLayer、Feature Flag、依存追加はなく、今回の要件のための構造Follow-upは不要。Source検証後の実反映Gateは利用者の訂正に従い親の完了条件へ追加し、以下の記録で完了を確認した。

## 利用者の完了条件訂正

2026-10-07、利用者「反映までやってから完了では？」を受け、Source受入だけでDONEにした判断を訂正してIN_PROGRESSへ戻した。P/C/RのSource受入と48件の実DB成功は保持する。現在Installedは0.1.39で、R10の修正も保全する。

- [x] 通常Control Plane/Protocol/Runner checkoutへR9の限定差分を反映し、既存差分を保全する。
- [x] R9-Dの0.1.40候補を受け入れ、必要な署名・公証を経てローカル配布情報とInstalled Runnerへ反映する。
- [x] 登録・Credential・journal・Repository bindingsを保持したまま、利用中のControl PlaneとRunnerが新Contextを扱えることを確認する。実環境確認が終わるまで親をDONEにしない。

子D: [R9-D](./AWOP-09-19-C19-R9-D-local-reflection.md)。

## 実反映完了

2026-10-07、利用者の明示的な許可を受け、0.1.40のApp本体と同梱Runtimeを既存設定で署名しApple公証へ送信した。公式sign-notarizeは終了コード0。署名済みdistributionと生成DMGのofficial require-signed verifyはともに成功した。成果実体はacceptance-artifacts/AWOP-09-19-C19-R9-D/signed-0.1.40に保持する。

通常Control Plane/Runner/Protocolへ受入済み11 Source/TestファイルとConsumer Protocolの指定4ファイルを反映し、コピー前の基準一致・コピー後のbyte一致を確認した。mainだった通常Runner/Protocolはlocal/evidence-reflection-r9-20261007へ非破壊的に分離し、他者の既存差分を保持した。変更前ファイルをordinary-beforeへ保存した。Control PlaneのNext開発サーバーを設定内容変更なしで標準自動再起動し、新listenerと新Runtimeの読み込みを確認した。

既存installation updateにより0.1.39→0.1.40はupdated/PAUSEDで成功。署名検証した候補へApplicationsのAppを切り替え、旧0.1.39 Appを保持した。Native画面の登録「完了」と「Runnerを起動しました」を確認した。既存Credential・登録・journal・Repository bindingsを保持し、Server側のCONNECTEDと再起動後の直近heartbeatを確認した。Installed manifestは0.1.40/signed/notarizedで、R9 Runtime/Protocol moduleは候補とbyte一致した。

ローカルWebのDMGとControl Planeのrelease metadataを0.1.40へ更新。既存mkcertの公開CAを使ってTLS検証を維持し、実HTTPS downloadでHTTP200とSHA-256一致を確認。DMG SHA-256は019a9918131932069d29cfa142ac7d44801a59d6c57d7ed37a93d50396142597。再起動後のprojects APIは未認証要求を403で拒否し、5xxなし。前回成功の48件実DB結合検証とSource検証は同一成果物のEvidenceとして再利用した。

今回の反映先は利用中のローカル環境。Staging/Productionへのdeploy、Commit/Push、外部AIへの実会話送信、過去の失敗会話の再送・書換えは実施していない。実装だけを完了扱いにした判断を訂正し、ローカル反映と接続・ダウンロード確認を終えて親を受け入れる。
