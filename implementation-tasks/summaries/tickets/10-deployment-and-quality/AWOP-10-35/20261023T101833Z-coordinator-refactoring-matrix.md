# AWOP横断リファクタリングの成果対応

- Worker: coordinator
- Attempt: 最終ローカルSourceの横断確認
- Outcome: 採用したRefactorのローカル実装・必要検証完了。Jevの正式受入と外部工程は別に記録
- Execution Repository: spec / protocol / control-plane / runner / web
- Updated At: 2026-10-23T23:57:11.435Z

## 元計画との対応

| フェーズ | 実施内容と採用した境界 | 検証・制限 |
| --- | --- | --- |
| 0 計測 | PR／定期CIのBaseline、工程別の局所wall／user／system計測を保存 | [Baseline](./20261022T134600Z-coordinator-baseline.md)。Release履歴0件、必須チェック設定はAPI制限で未取得。Hosted同条件比較と実Runner負荷は未計測 |
| 1-A Control Plane CI | 既存PR154の小さな準備を維持し、Criticalでmaintenance→remainingの順にリセットツールとDemo CLIを生成 | 最終CriticalはDomain出力を退避した状態でも104 pass／0 skip。専用Human Gateは後述 |
| 1-B Control Planeビルド | checkの生成・4 emit・web noEmit・Nextを追跡し、独立した診断責務とJobごとの生成を維持 | [工程調査](../../../2026-10/23/20261023T022551Z-control-plane-ci-preparation-design-20261023-slot-1-attempt-01.md)。同じrootでもambient／JSX／生成Next型が異なる。install／resetの暗黙生成抑止は、クリーンinstall契約の検証なしに採用しない。単独noEmit scriptはcheckから呼ばれず、削除しても短縮にならない |
| 1-C DBテスト所有権 | Claimのcommitted replay、production Generation fence、Gate競合、WAITINGの3投影とR4停止証明、Cancel C2を現行ownerへ整理・登録。置換成功後に旧2suiteと重複ケースを削除 | C11／C18／C19のProject限定fixture cleanupを修正。C20は同じcleanupに加え、既存の承認者またはTask Assigneeだけに表示する要件に合うRole・Membership・Assigneeのfixture前提と後片付けを揃えた。製品の認可filterと元の4ケースの期待値は維持。無条件Criticalを維持し、変更ファイルselectorは導入しない。選択不能時にもCriticalを狭めない |
| 1-D Runner CI | 同一production型検査の重複を削除し、tarball cacheを通常／Releaseで保持。固定Protocolの宣言guardを修正。既存Finalizer／Transport19件を通常Unitへ追加 | Unit966件中965 pass／既存任意の署名fixture1 skip。Integration243 pass、Native build、再bundleした未署名directory／実DMG検証成功。署名／公証／Guest実機を成功とは扱わない |
| 1-E Protocol CI | Job内compiler3回→1回。最後のpackだけscriptsを抑止し、Git Consumer用のpublic prepareは保持 | 190 pass、最終72生成物／74配布メンバー／12公開入口。局所packの既存比較はwall3.38→0.42秒、user4.31→0.43秒、system0.41→0.11秒。Hosted全体の改善率ではない |
| 1-F Web CI | NodeNextとBundler／JSXを保持し、2回目のCompilerを同じインストール済みentrypointへ直接起動 | 強制統合は診断を変えるため不採用。3組の交互計測で生成物一致。wall平均11.09→11.34秒で、安定した時間短縮は確認できず。compiler2→1とは主張しない |
| 2 Protocol契約 | Finalizer／初期解析／会話／CLI Taskを変更理由ごとのownerへ移動。登録の実装は既存公開モジュールに置き、中継主体のファイルを残さない。公開入口・Wire・validatorの対応を維持 | AWOP-10-36／C4の独立レビューと3 Consumerの型互換。配置訂正後も190 Test、strict Build、packageと12公開入口を確認。固定依存の64生成ファイルは3 Repositoryで一致。外部再installは未実行 |
| 3-A Control Plane判断 | Request更新入口2箇所の認可結果照合をprivate predicateへ集約。read側のproperty順・catch-to-falseを維持 | C8の55対象Testと独立レビュー。Transportのparse／認可／Transaction／公開errorは既存ownerを保持。不正nested値のfallbackと拒否は別規則なので統合しない |
| 3-B Cancel | 開始Transactionの重複エラー変換を既存assertionへ集約 | C7の12 Unit、6実DB、独立レビューと最終Critical。Task CAS→Execution／Command失効→Claim／Lease解放→Queue→履歴／Audit、terminal確定の責務は分断しない |
| 3-C Runner常駐／復旧 | Installed VM capability・単一registry・process観測・停止確認を同じownerへ移動 | C5の30対象Test、R10 Integration、独立レビューと最終Runner検証。Mainのconnect→reconcile→replay→availability→loops、終了時cleanup、Session境界は既存ownerを維持。行数だけの分割や新しいState Machineは追加しない |
| 3-D Git／Finalizer | 同じ安全停止理由からresult／Journal／postStateを作る12箇所の規則を集約 | C6の33対象Test、Finalizer／Transportの既存19件、最終Unit／Integration。operation固有の観測・write・再送・recovery・通知順を維持 |
| 4 Web | Map承認で1つの不変draftを再利用し、choice別payload変換を既存logicへ集約。Settings APIの重複status Mapを削除 | C9／C10の公開UI→adapter、stale／retry、403／outage／動的fetch検証、独立レビュー。MapsはAPI／logic／取得／dialog／pollの既存ownerを保持。権限とlifetimeが異なるpollを統合せず、Phase1 Map例外も保持 |
| 5 横断確認 | 各Repositoryの最終入力と実際の成功記録を照合。通常／DB／Native／未署名配布物／Webの責務を分けて確認 | 下表。未変更の成功済みSuiteは繰り返さず、後から変更した入力だけ再検証する。Hosted CI・Merge・署名公証は未実行 |

## 最終ローカル検証

| Repository | 実行結果 | 入力対応 |
| --- | --- | --- |
| Control Plane 通常 | 全check工程成功。2223件中1965 pass、258件はDB無効の通常skip | Git metadata不足を所有コピーで直した後、成功済み準備を再利用して後半を再開。最終登録後も通常338ファイルの一覧と実行生成物のbytesが同一。DB skipを必須DB成功と数えない |
| Control Plane Critical | 全22ファイル、104 pass／0 fail・skip・cancel・todo | 最終C13／C15／C17を含むfingerprint `e635349360cff4320c85b728a3e60941d6ece491b5a7af5d2c8719a4aa11420f`。Domain出力なしでmaintenance／remaining準備だけを使用 |
| Control Plane 定期／専用 | 影響する既存定期グループ59件（foundation9／workflow22／product28）と専用Human Gate1件が全件成功。fail・skip・cancel・todoは0 | C19のCancel10件、C20のBrowser16件を含む。無変更の他の定期／手動グループは再実行していない |
| Runner | Unit966／965 pass／任意署名fixture1 skip、Integration243 pass、Native・未署名directory／DMG成功 | fingerprint `f1c839b64b03886b227040ae509b770bf2eb82cc7c44ab4b618c394ca4051163`。package以外の407 tracked入力とVM moduleは成功済みIntegration／Nativeと同一 |
| Web | root103＋nested553 pass、0 fail・skip、Lint・型検査・Next build成功 | fingerprint `d2f14f4678f57a29478e92c533ed459bb1e30b91f3747caa0307af83e2d08084`。15 root／52 nestedファイルを維持 |
| Protocol | 配置訂正後190 pass、strict Build・clean package・12公開入口成功。公開契約を維持し、Consumer変更なし | 61入力SHA `b23b96452cc78ab47e6b2af3d624b4eab352ab3f87d99ef8f201e29036879689`、空の出力先で生成した72ファイルSHA `7ceafe344005f0f5b600a848c8b054f014001b98748406cd72c043cb0642c234` |

## 検証ツールの訂正

リセット時のPrisma生成先を共有していた初期ツールを修正し、その後のDB検証はmutable Prisma packageとClient生成先を専有した。別途、独自にJitiのmodule cacheを無効化した検証でclass identity不一致が起きた。小さな非DB probeで無効時だけ不一致、CI既定の有効時は一致することを確認し、独自設定を外してCritical104件を再実行した。既存の原子性ケースを含め全件成功。これらを製品修正や成功した初回実行として扱わず、診断記録は共通基盤に保持した。

## 受入と残る確認

コードの適用、実行した検証、独立レビュー、Jevの正式受入を区別する。閾値未満の評価を成功へ書き換えず、元のReportと履歴を保持する。最新の正式受入状態は親Ticketに記録する。

GitHubは承認済みの読み取りだけを使用した。PR154はopen、未mergeで、headは93ca4c4。Runner Release workflowには実行履歴がない。Hostedの最終CI／同条件CPU負荷、必須Branch Protectionの確認、実Git依存再install、署名公証／正式Release／Guest実機は、この局所成功から推定しない。Commit・Push・PR投稿・Merge・Deploy・外部設定変更は行っていない。

既存の別問題候補（Finalizer配線／UNKNOWN Journal、local Plan再送の依存比較、Web RETURN入力条件／非同期lifetime）は、純粋なRefactorで修正済みにせず[親Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-35-ci-optimization.md#純粋な整理から分離した確認事項)と調査報告へ残す。未登録の候補を実証済み不具合や新仕様とは扱わない。

## 最終登録Sourceとの一致

最終登録Source fingerprintは`3811b827fccd90fd9c4b0722c077cd5ee7963a4f59cc1b8c27de4c4cdde066e1`。成功済みCriticalのSourceとはC19／C20のfixtureだけが異なり、他の1372 tracked入力は同一だった。Cancel成功入力、専用Human Gate成功入力、最終Browser成功案についても、影響しない入力を個別に照合した。通常338ファイルの一覧と実行生成物、変更fixture以外の再emit生成物も一致した。

C20は、Role・MembershipとそのProject限定cleanupを含む所有コピーでstrict emitとBrowser16件を成功させてから、同一Sourceを登録Repositoryへ適用した。Rootが対象testのbytesとSource全体のfingerprint一致を確認したため、同じ成功済みテストを再実行していない。共有の生成済みPrisma Clientは訂正後のhashから変わっておらず、検証DBと生成先はすべて専有した。既存DBには接続していない。

5 Repositoryの`git diff --check`も成功した。未コミットの変更として保持し、既存Node更新や他者差分を上書きしていない。

## 正式受入の記録

共通CLIでACCEPTEDなのはAWOP-10-35-C2、AWOP-10-35-C1、AWOP-10-36、AWOP-10-35-C4、AWOP-10-35-C5、AWOP-10-35-C6、AWOP-10-35-C7、AWOP-10-35-C18、AWOP-10-35-C19。未受入はAWOP-10-35-C0、AWOP-10-35-C3、AWOP-10-35-C8、AWOP-10-35-C10、AWOP-10-35-C9、AWOP-10-35-C11、AWOP-10-35-C12、AWOP-10-35-C13、AWOP-10-35-C14、AWOP-10-35-C15、AWOP-10-35-C16、AWOP-10-35-C17、AWOP-10-35-C20で、局所実装・Root検証とは別の状態として保持する。自動Summary保存エラーはない。

Cancel fixtureとWAITINGの実装・Root実DB検証は完了しているが、C11の完了Report引継ぎとC15のread-only受入確認は共通CLI上で保留。C20ではRootの差分・AST・Source一致・実DBによる充足判断と、Jevの低確信度の非充足判断が一致していない。Jev結果と追加診断は保存し、正式受入を保留した。追加診断の低確信度から不足原因を断定していない。

## Protocolの配置訂正（2026-10-23）

利用者の「exportだけを残したファイルを作らない」という指示を反映した。登録の12宣言を内容を変えずに既存の`runner-protocol-contract.ts`へ戻し、追加した`runner-registration-contract.ts`を削除した。availability型と他4契約の互換exportは維持した。他の66入力は同一で、新しいファイルは追加していない。4 Runtime Repositoryの変更中TS／TSXにも、importと再exportだけのファイルはない。

既存テスト190件はすべて成功し、Rootが宣言本文の一致、12公開入口、登録parserとerror classのidentity、不正入力の拒否を確認した。作業checkoutの無視対象distには削除済みSourceの古い2生成物が残るため、空の出力先からstrict Buildし、72生成物とREADME／manifestの計74配布メンバーに削除済みモジュールがないことを確認した。ConsumerのSource・固定依存は変更せず、既存Consumer検証を再実行したとは扱わない。

[修正Report](../../../2026-10/23/20261023T124117Z-protocol-forwarding-facade-cleanup-slot-1-attempt-01.md)に対し、Rootの検証と条件別評価を経て`protocol-forwarding-facade-cleanup`をACCEPTEDとした。既存Taskの過去の受入や、他Taskの保留を変更するものではない。

## 内部中継の一括除去と追加検証

[後続の作業記録](./20261023T235711Z-coordinator-forwarding-removal.md)で、Control Plane30／Runner2／Web1の内部中継を削除した。参照元102ファイルと削除済みroot／aliasを整理し、業務・Test本体と公開入口を維持した。ここまでの入力SHA／配布物は各時点の記録として保持し、今回の最終Sourceと同一とは扱わない。

最終Next build／strict／Lint／通常Test、Critical104件と所有権DB9件は成功。Runnerのsandbox失敗は同一生成物の対象9件再実行で成功を確認し、Webは未使用barrel以外の221入力を維持した。一方、追加7DBグループ45件中24件は変更前にも同じ失敗を再現した。既存の型だけの旧constructor参照・fixture cleanup等の不整合を修正済みとせず、定期DB全体が成功したとは扱わない。現在の実装範囲・検証境界・共通CLI状態は後続記録を参照する。
