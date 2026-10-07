# AWOP-09-19-C19-R9-P: 仕様チャットのEvidence Context契約

- 状態：DONE
- 所有Repository：awop-protocol
- Environment Profile：none
- Group Branch：coordination/initial-analysis-progress-20261006
- 優先度：P1
- 見積もり：1人日
- 対応要件：親R9の利用者依頼・AC
- 依存：なし（親の固定契約と既存Context実装）

## 目的

仕様チャットのEvidence Context契約。

## Write Scope

- `runner-api/request-intake-contract.ts`
- `tests/request-intake-contract.test.ts`

## 対象

- [x] 既存実装を最小限更新し、変更境界の回帰を追加する。

## 受け入れ条件

- [x] version 2の固定Metadata、上限・重複・範囲・不正値・unknown fieldを検証する。
- [x] version 1の旧Context読取を維持する。version 2の架空Evidence IDを拒否し、空配列と実在ID部分集合を受け付ける。

## 検証

- [x] typecheck、build、対象Test、git diff --check成功。既存公開Contractへの影響をReportで明示。

## 固定する契約

Request Intake Context version 2へavailableEvidenceを必須追加する。既存version 1は従来形の読取を維持し、Evidenceが供給されたと捏造しない。新規Server入力はversion 2で生成する。各項目はevidenceId、repositoryId、mapVersionId、mapVersionNumber、baseCommitSha、analyzedPathCount、unconfirmedItemCountの7項目だけ。IDは既存のopaque identifier、Map番号は正整数、Commitは40桁hex、件数は非負整数。最大128件、重複evidenceIdと許可Repository外を拒否する。安全な解析概要はこの固定Metadataから伝え、safeSummary丸ごと・Raw Log・ソース・Credentialを渡さない。version 2のCONTRACT_DRAFT.evidenceRefsはavailableEvidenceのIDの部分集合だけを許可し、空配列は許可する。既存Task Contract schemaは変更しない。

## 共通制約

利用者は2026-10-07にMap作成済みEvidenceを仕様チャットへ渡す修正を依頼した。既存Group Branch coordination/initial-analysis-progress-20261006を継続し、DONEのR6/R7/R8差分を基準入力として保持する。Commit・Push、外部AI/GitHub/Apple接続、署名・公証・配布・Installed Runner更新、実会話の再送は行わない。製品Sourceは所有Repositoryのみで変更する。

## Coordinator受入

attempt-01の2ファイル差分を確認。version 1/2のdiscriminated union、固定7項目の閉じたparser、最大128件とID部分集合の検証を確認。既存Task ContractとConversation envelopeは変更なし。Workerの型検査・Build・対象5件・diff check成功を確認。Consumerへの接続はC/Rと親のGateで扱う。
