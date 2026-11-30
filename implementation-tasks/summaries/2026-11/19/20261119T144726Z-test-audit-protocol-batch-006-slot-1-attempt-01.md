# test-audit-protocol-batch-006 実行Summary

- Task: test-audit-protocol-batch-006
- Worker: slot-1
- Attempt: e079facc-e0f5-4d08-829b-4004a60f3693
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:47:26.008Z

## 実行結果

静的調査の結果、対象は6宣言・通常実行時6テスト。主分類はA: 6、B: 0、C: 0、D: 0、E: 0、F: 0、U: 0。テスト実行やファイル変更はしていない。分類は各テスト全体についてであり、個々のアサーションの重複や検出力の不足と実行状態は別に評価した。

## 変更Path

- なし

## 検証

- 静的調査: 対象テスト、package.json、CI workflow、関連validator・近接テスト・要件を閲覧: 完了。テスト実行は禁止されているため未実施。

## Findings

- 報告（未検証）: tests/repository-impact-analysis.test.ts:22 — A。現行Mapのgraph nodeを参照する解析の受理・値の一致、impact commandの受理、対応する成功resultの受理、resultへのrequestIntakeDecision混入の拒否を一件で検査する。特にcommand/result経由の参照整合とContract権限を与えない境界が対象。tests/request-intake-contract.test.ts:82-101にも解析検証はあるが、別のDecision入力境界なのでBの同一代替にはしない。
- 報告（未検証）: tests/repository-impact-analysis.test.ts:29 — A。1テスト内のループでrepositoryId=repo-b、mapVersionId=old-map、mapNodeId=invented、paths=[src/other.ts]、paths=[.env]の5入力を順に拒否し、さらにPLANNING actorと外部graph relationを拒否する。前のassertionが失敗すると後続入力は実行されない。tests/request-intake-contract.test.ts:99-101は類似の4不正参照を検査するがDecision境界であり、commandに対応づくresult境界の代替とは断定できない。
- 報告（未検証）: tests/repository-impact-analysis.test.ts:36 — A。空のimpactとlimitationsの受理、REFERENCE_ONLYの保持、65件の拒否、絶対パスを含むlimitationの拒否を検査する。ただし65件は同一impactを複製しており、common/repository-scope-assessment.ts:213の重複拒否でも失敗するため、件数上限だけの回帰を検出する証拠にはならない。この弱いアサーションがあることと、テスト全体が他の有意な契約を検査することは両立する。
- 報告（未検証）: tests/repository-impact-analysis.test.ts:42 — A。AWAITING_REQUESTER_APPROVAL状態のimpact commandと成功resultの受理、およびREQUEST_MESSAGE・REQUEST_ANSWERの2操作の拒否を検査する。ループはテスト登録ではなく1テスト内の逐次検査。承認待ちの読み取り専用操作と編集操作の区別を扱う。
- 報告（未検証）: tests/repository-impact-analysis.test.ts:50 — A。impact配列のindex 0がgetterの場合、特定のvalidatorエラーで拒否することを検査する。getter内のassert.failは通常そのメッセージが期待regexと一致しないため呼出し検出に役立つが、実装がgetterの例外を捕捉して期待エラーへ変換する場合は実行を見逃しうる。呼出し回数を別にassertするtests/request-intake-contract.test.ts:112-116はDecisionオブジェクトの別プロパティであり、配列要素への同一代替ではない。
- 報告（未検証）: tests/repository-impact-analysis.test.ts:55 — A。実在Directoryのnodeを参照していても、その下の未登録src/invented.tsをimpact pathsに追加すると拒否する。Directory配下というだけで存在証拠としないpublic parser境界を検査する。
- 報告（未検証）: 登録数はtest(...)の静的宣言6、実行時登録6。データ駆動のtest登録はなく、:30の5 overrideと:46の2 operationはいずれもテスト本体内のループである。複数assertionは上記各項に列挙した。
- 報告（未検証）: 実行経路: package.json:60-65のnpm testはbuild・型テスト成功後にnode --test --experimental-strip-types tests/*.test.tsを実行し、対象ファイルはglobに一致する。.github/workflows/ci.yml:3-7,16-19,38-39はPRとmainへのpushでself-hosted runner上のnpm testを指定する。runnerの可用性や実際のCI成功は未確認。実行条件と検出価値は独立し、実行されるテストにも弱いassertionはありうる。Dを支持する常時不成立の条件は確認されない。
- 報告（未検証）: 要件根拠: requirements/03-request-contract.md:88は完全なMapと現在の権限・Map Versionによる検証、同:177-181は仕様に紐づく影響情報と参考情報の非自動反映、旧Runner応答の互換性を定める。対象の手動impact操作の廃止を要件だけで断定せずFにはしない。
- 報告（未検証）: 提示された開始時git状態はcommit 81074acを示し、指定baseline 81074ac10f0502472cc7f7ffb7597814b71e4a0dと短縮IDが一致する。現在の完全HEADや実行後の変更は独立に検証していない。

## Follow-up

- なし
