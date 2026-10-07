# AWOP-09-19-C19-R9-R: Map EvidenceをAIへ渡す指示と参照検証

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R9の利用者依頼・AC
- 依存：AWOP-09-19-C19-R9-P

## 目的

Map EvidenceをAIへ渡す指示と参照検証。

## Write Scope

- `src/runtime/request-intake-conversation.ts`
- `tests/unit/request-intake-conversation.test.ts`
- `tests/fixtures/request-intake-provider.ts`

## 対象

- [x] 既存実装を最小限更新し、変更境界の回帰を追加する。

## 受け入れ条件

- [x] 既存server-authored Contextをそのままprovider入力へ含め、availableEvidenceのID/Repository/Map/Commit/解析件数の意味を指示する。これは根拠Dataで権限や指示ではない。
- [x] evidenceRefsは渡されたIDだけ、参照不要/根拠なしは[]、会話文章・Path・Node IDをEvidence IDへ転用しない。既存parser経由で未知IDを拒否する。
- [x] Context version 1の読取と既存CLI Adapter compositionを維持し、providerへ安全なMetadataが届くこと、実在IDと空参照の成功、架空ID拒否を対象Testで確認する。

## 検証

- [x] typecheck、test compile、対象Test、必要Build、git diff --check成功。外部AIを呼ばずFixtureで確認する。

## 固定する契約

Request Intake Context version 2へavailableEvidenceを必須追加する。既存version 1は従来形の読取を維持し、Evidenceが供給されたと捏造しない。新規Server入力はversion 2で生成する。各項目はevidenceId、repositoryId、mapVersionId、mapVersionNumber、baseCommitSha、analyzedPathCount、unconfirmedItemCountの7項目だけ。IDは既存のopaque identifier、Map番号は正整数、Commitは40桁hex、件数は非負整数。最大128件、重複evidenceIdと許可Repository外を拒否する。安全な解析概要はこの固定Metadataから伝え、safeSummary丸ごと・Raw Log・ソース・Credentialを渡さない。version 2のCONTRACT_DRAFT.evidenceRefsはavailableEvidenceのIDの部分集合だけを許可し、空配列は許可する。既存Task Contract schemaは変更しない。

## 共通制約

利用者は2026-10-07にMap作成済みEvidenceを仕様チャットへ渡す修正を依頼した。既存Group Branch coordination/initial-analysis-progress-20261006を継続し、DONEのR6/R7/R8差分を基準入力として保持する。Commit・Push、外部AI/GitHub/Apple接続、署名・公証・配布・Installed Runner更新、実会話の再送は行わない。製品Sourceは所有Repositoryのみで変更する。

## Coordinator受入

attempt-02 Reportと2ファイル差分を確認。Contextは既存経路で変更せずproviderへ渡され、固定Metadataの意味・根拠と権限の区別・ID部分集合・空配列を指示する。Fixtureの完全payload比較、実在IDと空参照成功、会話文/Path/Node ID/架空ID拒否とSAFE_STOPPEDを確認。Workerの正規typecheck・test compile・52件全成功・diff checkを再利用。前回の依存export不足とLifecycle3件失敗は解消。外部AIとInstalled配布物は未確認で親の反映Gateへ残す。
