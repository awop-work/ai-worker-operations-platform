# AWOP-09-19-C19-R9-C: 現在MapのEvidence投影と保存時再確認

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R9の利用者依頼・AC
- 依存：AWOP-09-19-C19-R9-P

## 目的

現在MapのEvidence投影と保存時再確認。

## Write Scope

- `src/control-server/request/request-intake-context.ts`
- `src/control-server/request/request-intake-map-evidence.ts`
- `src/control-server/request/request-intake-result-ingress.ts`
- `src/control-server/request/supervisor/supervisor-proposal-validation-core.ts`
- `tests/unit/request-intake-context.test.ts`
- `tests/unit/request-intake-result-ingress.test.ts`
- `tests/integration/request-intake-conversation.test.ts`

## 対象

- [x] 既存実装を最小限更新し、変更境界の回帰を追加する。

## 受け入れ条件

- [x] 既存PrismaのMapVersion/EvidenceをProject・Generation・許可Repository・CURRENT・CONFIRMED・PROJECT_INITIAL_ANALYSISで絞り、必要Metadataだけを供給する。保存済みsafeSummaryの必要な整数項目を検証し、未知・危険・欠落Dataを捏造しない。最大128の決定的順序と空の場合を扱う。
- [x] IngressのcurrentSnapshotも同じ投影規則で再構成し、Context snapshot比較と既存strictなEvidence参照確認を維持する。任意文字列を自動Evidence登録しない。
- [x] 権限・Project/Repository越境・旧Map・失効・Generation不一致・改変/削除・実在参照・空参照をUnitと既存Integrationに追加する。

## 検証

- [x] 正規型検査/compile、対象Lint、Unit成功。既存隔離awop_test bootstrap用Integrationを準備し、DB実行はCoordinatorが行う。外部DBと開発DBを変更しない。

## 固定する契約

Request Intake Context version 2へavailableEvidenceを必須追加する。既存version 1は従来形の読取を維持し、Evidenceが供給されたと捏造しない。新規Server入力はversion 2で生成する。各項目はevidenceId、repositoryId、mapVersionId、mapVersionNumber、baseCommitSha、analyzedPathCount、unconfirmedItemCountの7項目だけ。IDは既存のopaque identifier、Map番号は正整数、Commitは40桁hex、件数は非負整数。最大128件、重複evidenceIdと許可Repository外を拒否する。安全な解析概要はこの固定Metadataから伝え、safeSummary丸ごと・Raw Log・ソース・Credentialを渡さない。version 2のCONTRACT_DRAFT.evidenceRefsはavailableEvidenceのIDの部分集合だけを許可し、空配列は許可する。既存Task Contract schemaは変更しない。

## 共通制約

利用者は2026-10-07にMap作成済みEvidenceを仕様チャットへ渡す修正を依頼した。既存Group Branch coordination/initial-analysis-progress-20261006を継続し、DONEのR6/R7/R8差分を基準入力として保持する。Commit・Push、外部AI/GitHub/Apple接続、署名・公証・配布・Installed Runner更新、実会話の再送は行わない。製品Sourceは所有Repositoryのみで変更する。

## Coordinator追加指摘

Map初期解析EvidenceのcontractVersionIdはnullであり、既存strict validatorのvalidateReferenceCollection(requireContractMatch=true)はこれを不正Contract Versionとして拒否する。実在IDを渡した契約が承認待ちまで通る親ACを満たすため、この境界も修正する。CONTRACT_DRAFTに限り、再確認済みCurrent Map Evidenceのserver-owned Snapshotを用いてPROJECT_INITIAL_ANALYSIS・taskId null・contractVersionId null・CONFIRMED・Project/Generation・Map Version対応を検証した参照を許可する。他のTask/Execution EvidenceやProposal kindのContract Version境界を緩和しない。Evidence行のcontractVersionIdを捏造・書換えしない。未知/旧Map/越境/失効やSnapshotの根拠なしでは拒否する。

Integrationを新しいSource Snapshotで実行できるよう、対象compileの出力先と再現CommandをReportへ明示する。必要なら既存tsconfigを継承し、既存integrationとbootstrapを含むfocused compileをdist配下へ生成する。旧dist/control-plane-testsを成功Evidenceとして流用しない。

## Coordinator検証記録

attempt-07の実差分と最新コンパイル出力を確認。Workerのcompile・Unit 14件・対象Lint・diff check成功を再利用した。Coordinatorは既存request-intake-database bootstrapを用い、専用awop_testの一意な隔離schemaで結合検証を実行した。受入済みRunnerのコンパイル出力をAWOP_INTAKE_RUNNER_RUNTIMEへ指定し、48件成功、失敗・cancelled・skip・todoはすべて0、終了コード0。隔離schemaはbootstrapのfinallyで削除された。

実在する初期解析Evidenceを使うContext→契約保存→承認待ち、空参照、架空IDのtransport早期拒否と再送時の拒否、旧Map・Evidence削除・Project越境・Binding/権限/Generation変更、Runner経由とdurable replayを確認した。製品のEvidenceを生成・改変せず、Task/ExecutionのContract Version境界を維持する。配布・Installed Runner更新・実AI呼出しは実施していない。
