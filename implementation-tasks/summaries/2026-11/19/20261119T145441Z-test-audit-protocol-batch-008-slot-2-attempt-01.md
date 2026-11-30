# test-audit-protocol-batch-008 実行Summary

- Task: test-audit-protocol-batch-008
- Worker: slot-2
- Attempt: 9e3bce15-6d71-4c2e-b54a-80d9fbbf6351
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:54:41.492Z

## 実行結果

静的監査: 13 test宣言、登録される実行時testも13件。内訳 A=12、C=1、B/D/E/F/U=0。ループはすべてtestコールバック内の入力展開であり、追加test登録ではない。各Aは記載した重要な境界の少なくとも一部を保護するという判定で、個々のassertionすべてが他テストと重複しないという意味ではない。実行はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、.github/workflows/ci.yml、関連テストおよびrequirements: 実行・ビルドなし。13件の明示的test登録を確認し、反復はコールバック内であることを確認。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:3-8,16-19,38-39 はPRとmainへのpushでself-hosted runner上のnpm testを指定。package.json:60-65はbuild、型テストに続きnode --test --experimental-strip-types tests/*.test.tsを実行するため対象2ファイルを包含する。runnerの可用性や実行成功は未確認。実行状態と価値分類は独立しており、CIで実行予定であることはA/Cの判断根拠ではない。
- 報告（未検証）: tests/request-intake-contract.test.ts:25 — A: draft validation preserves safe contract failure details。空goal、欠落goal、scope衝突それぞれのvalidator結果とparse時の安全なメッセージ・cause非公開、null contractの固定メッセージを検査。3入力は1テスト内の反復。
- 報告（未検証）: tests/request-intake-contract.test.ts:82 — A: Contract draft impact metadata stays detached from the Contract and revalidates current Map references。正常値、契約との分離、凍結、任意項目、省略可能な空影響、現在Mapの参照検証、旧contextとの互換、非draftへの禁止、余分なpropertyとgetter拒否を検査。反復パラメータはforeign repository、old map、invented node、invented pathの4件、およびv1/v2 contextの2件。requirements/03-request-contract.md:88,173が現行権限・Map参照の再検証を要求する。repository-scope-assessment.test.ts:97はassessmentの参照であり、impactAnalysis経路全体の同等代替ではない。
- 報告（未検証）: tests/request-intake-contract.test.ts:119 — A: every Decision can propose existing questions answered by a Requester conversation entry。CONTINUE、CLARIFYING、CONTRACT_DRAFTの3種類で有効な回答参照と省略を受け入れ、重複、foreign ID、supervisor回答、未知sequence、欠落sequence、余分なtextの6入力を拒否し、安全な参照エラーを検査。requirements/03-request-contract.md:78の保存済み質問・回答照合に対応するが、Serverの認可・永続化そのものは検証しない。
- 報告（未検証）: tests/request-intake-contract.test.ts:134 — A: request intake context validates server snapshot, sequence, and repository scope。会話凍結、重複allowlist、未来sequence、余分なlocalPath、許可外repositoryおよび異なるprojectのdraft拒否を検査。
- 報告（未検証）: tests/request-intake-contract.test.ts:151 — A: request intake context accepts zero-based history and an empty repository allowlist。0開始履歴と空履歴・空allowlistを受理し、CONTINUEは許可、draftは拒否。反復の5入力は負の会話sequence、空履歴と不一致sequence、負のentry sequence、重複sequence、最終sequence不一致。
- 報告（未検証）: tests/request-intake-contract.test.ts:193 — A: intake decisions are closed and structurally match their kind。3 decision種の受理と、CONTINUEへのquestions、CLARIFYINGへのcontract、repository不整合、空質問、余分なpropertyの5入力の拒否を検査。
- 報告（未検証）: tests/request-intake-contract.test.ts:215 — A: request intake v2 validates fixed available evidence metadata and limits。evidence保持・凍結、0件および128件受理と129件拒否を検査。残る拒否入力は重複ID、許可外repository、mapVersionNumber 0、負のanalyzedPathCount、少数のunconfirmedItemCount、不正SHA、追加safeSummary、v2のevidence欠落、v1へのevidence追加。Array.fromはfixtureを生成するだけでtest登録しない。
- 報告（未検証）: tests/request-intake-contract.test.ts:240 — A: v2 CONTRACT_DRAFT evidence references must be a subset of supplied evidence。空と提供済み参照を受理、未提供参照を拒否、空evidenceおよびv1 legacy参照の互換を検査。
- 報告（未検証）: tests/result-event-delivery.test.ts:12 — A: Result/Event duplicate, out-of-order, and expired deliveries use common error codes。記録済みeventの再送、sequence飛び、期限到達をそれぞれ拒否し、native Error・code非公開・固定メッセージを検査。記録・検証用のメモリ内状態であり、実サービスの永続的な冪等性や順序保証を検証するものではない。
- 報告（未検証）: tests/result-event-delivery.test.ts:79 — A: Result/Event operation mismatch and malformed state do not expose payload values。異なるoperationのpayloadを含むresultと必須情報不足のresultを拒否し、固定エラーおよびpayload非露出を検査。後者はタイトルと異なり不正stateではなく不正delivery入力。
- 報告（未検証）: tests/result-event-delivery.test.ts:118 — A: malformed Result/Event state fails without exposing invalid values。未知statusと過長accepted IDの2 stateを反復し、不正入力エラーと値の非露出を検査。
- 報告（未検証）: tests/result-event-delivery.test.ts:159 — A: sequence overflow rejects without changing caller-owned Result/Event state。MAX_SAFE_INTEGERでの記録拒否と、呼び出し元stateのsequenceとacceptedIdsの不変性を検査。
- 報告（未検証）: tests/result-event-delivery.test.ts:187 — C: operation identity facade re-exports the Result/Event implementation。legacy公開exportとprivate dist実装の関数参照同一性だけを検査し、等価な公開動作を保つwrapperも失敗させるため、実装配線への依存が主。package.json:43-46とAGENTS.md:15のlegacy互換は維持が必要であり、この判定はlegacy export自体の削除を推奨しない。境界の存在は対象ファイル:12で直接import・使用されるが、参照同一性の代替検査とは主張しない。
- 報告（未検証）: 重複・不確実性: 関連するtests/repository-scope-assessment.test.ts:120-129はv1/v2のlegacy draftを受理するため対象:82の一部と重なるが、impactAnalysisの拒否や他assertionを同時に検出しない。Bに必要なケース全体の同一入力境界・観測結果・故障を満たす代替は確認できず、Bは0。Eは実境界の高コスト重複の証拠がなく、Dは条件不成立や無意味なassertionの証拠がない。Fについてcompatibilityまたは動的参照の排除根拠がなく分類しない。
- 報告（未検証）: 基準commit 81074ac10f0502472cc7f7ffb7597814b71e4a0d は依頼で提示されたもの。後続変更の証拠は今回読んだファイルからは見つかっていないが、HEADや差分は独立検証していない。

## Follow-up

- なし
