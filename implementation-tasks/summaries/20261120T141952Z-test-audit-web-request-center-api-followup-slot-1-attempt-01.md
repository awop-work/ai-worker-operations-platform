# test-audit-web-request-center-api-followup 実行Summary

- Task: test-audit-web-request-center-api-followup
- Worker: slot-1
- Attempt: 91278cdc-b0d0-4d4d-8fc1-a1f13c463fc7
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-20T14:19:52.622Z

## 実行結果

読み取り専用監査。対象は test() 呼び出し箇所9、展開後の登録11件（A 9、B 2）。テーブル内の96組およびその他のループは独立した登録ではない。CIの選択とテストの価値を分離し、実行結果は主張しない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象、対応adapter、関連代替テスト、CI・TypeScript設定、要件の一部を確認。テスト・コマンド・ネットワークは実行せず、ファイル変更なし。

## Findings

- 報告（未検証）: 共通境界: 全件が実際の Request Center adapter と Browser API client を通し、fetch をスタブした Response で置換する。HTTP入力・出力とクライアント変換を観測するが、Control Plane、実際の認可、DB、トランザクション、通信、サーバー側の冪等性は検証しない。実装参照 src/app/request-center/request-center-api.ts:312、src/browser/api-client.ts:65。
- 報告（未検証）: tests/request-center/api.test.ts:30 — A: 1登録。3応答で公開・private一覧の結合とprivate preview投影、作成結果、送信結果、3 URL、作成POST/body、本文trim・QUESTION body・CSRF headerを観測。公開wrapped形は要素数から間接検査し、そのID自体は検査しない。CSRFヘッダーは送信のみ、送信POST methodは明示assertなし。tests/api-client.test.ts:109 は汎用transportを扱い、これらRequest Center固有の経路・投影と同一ではない。
- 報告（未検証）: tests/request-center/api.test.ts:81 — A: 1登録。他Projectのprivate recordを含む一覧をPROJECT_SCOPE_MISMATCHとして拒否。認可そのものではなく、受信後のスコープ検査。正常な公開項目も同時に含めるため全体失敗を観測する。
- 報告（未検証）: tests/request-center/api.test.ts:93 — A: 1登録。privateRequestsにAPPROVEDを含めたときINVALID_RESPONSE。別Project拒否とは別のprivacy分類境界であり、認可の代替ではない。
- 報告（未検証）: tests/request-center/api.test.ts:105 — A: 1登録、内部3ケース: HTTP 403→ACCESS_DENIED、400→REQUEST_INVALID、503→UNAVAILABLE、それぞれstatus保持。権限拒否や障害をサーバーが実際に返すことは未検証。
- 報告（未検証）: tests/request-center/api.test.ts:118 — A: 1登録、内部2操作: CSRF情報なしのcreate/sendでCSRF_TOKEN_MISSING、fetch 0回。汎用clientのヘッダー検査 tests/api-client.test.ts:109 はRequest Centerによる送信抑止と同じ観測ではない。
- 報告（未検証）: tests/request-center/api.test.ts:128 — A: 1登録。別Requestのmessageを受信してPROJECT_SCOPE_MISMATCHとし、同一本文再送時に非空idempotency keyを維持。tests/request-message-retry.test.ts:9 のcenter例はHTTP 500後の保持と成功後の更新であり、成功HTTP応答のidentity不一致という異なる故障を検出しない。
- 報告（未検証）: tests/request-center/api.test.ts:143 — A: REQUEST_PLAN_CONTROL_STALE。409ボディのerror文字列に関係なくCONFLICT、reason未設定を検査。これはサーバー側のstale拒否ではなく、opaque conflictのUI向け変換。src/browser/api-client.ts:68 と src/app/request-center/request-center-api.ts:297 が示す通り識別子は読み取られるが409分岐で区別されない。
- 報告（未検証）: tests/request-center/api.test.ts:143 — B: DUPLICATE。上記STALE登録と同じadapter・409・CONFLICT/reasonを観測し、共通の409マッピング故障を検出できる。個別識別子に特別な処理を誤って追加する回帰はこのケース独自に検出できるため、削減判断はそのリスクとの交換。
- 報告（未検証）: tests/request-center/api.test.ts:143 — B: CONFLICT。同じ409汎用変換でSTALE登録が代替候補。ただしこの文字列だけを特別扱いする回帰は代替では検出できない。Bは現行の同じ分岐・観測に基づく限定的な重複判断。
- 報告（未検証）: tests/request-center/api.test.ts:155 — A: 1登録、内部2ケース: REQUEST_RUNNER_UNAVAILABLEの503はUNAVAILABLE/RUNNER_UNAVAILABLE、REQUEST_UNAVAILABLEの503はUNAVAILABLE/reasonなし。HTTP 503一般を扱う:105ではこの区別を検出できない。
- 報告（未検証）: tests/request-center/api.test.ts:166 — A: 1登録、内部96組。status={REQUEST_INTAKE, CLARIFYING, CONTRACT_DRAFT, AWAITING_REQUESTER_APPROVAL, APPROVED, WITHDRAWN} × (withdrawnAt,withdrawnFromStatus)の16行。行を列挙すると (null,null), (present,null), (null,REQUEST_INTAKE), (present,REQUEST_INTAKE), (null,CLARIFYING), (present,CLARIFYING), (null,CONTRACT_DRAFT), (present,CONTRACT_DRAFT), (null,AWAITING_REQUESTER_APPROVAL), (present,AWAITING_REQUESTER_APPROVAL), (null,APPROVED), (present,APPROVED), (null,WITHDRAWN), (present,WITHDRAWN), (null,UNKNOWN), (present,UNKNOWN)。presentは意図的に日付でない文字列。受理は(null,null)×最初の5 status、および(present,private prior 4種)×WITHDRAWNの計9組、残り87組はINVALID_RESPONSE。受理時はwireとのdeep equality、freeze、previewとapprovalCycleの不在も検査。unknown priorは状態整合性到達前にparse拒否される。日付妥当性や永続状態遷移は検査しない。
- 報告（未検証）: テーブルの代替比較: tests/request-contract-approval.test.ts:52 は同じ96組だが別adapterのgetRequest境界であり、Request Center createRequest独自のparse配線・投影の故障を検出する安定した同一境界代替ではない。Object.freezeの確認だけなら私的実装詳細寄りだが、登録全体は応答契約検査としてA。96ケースのコスト測定はなくEと断定しない。
- 報告（未検証）: CI選択: .github/workflows/ci.yml:59-71 は npm run check 後、dist-test/tests の2階層以上の *.test.js をfindして実行する。package.json:16 の通常testは最上位 dist-test/tests/*.test.js のみで、対象は単独では選択されない。tsconfig.test.json:13 は tests/**/*.ts を含み対象を出力する構成なので、CI後段のfind対象となる静的根拠がある。実際のCI実行、生成物、成功・失敗は未確認。選択状況自体を価値分類Dに混同しない。
- 報告（未検証）: D/Fについて: コード上、対象登録にskip/todoや常に真のassertは確認していない。ただし動的実行は未確認。廃止・到達不能や互換性確認を根拠とするF判断はしていない。A/Bは観測に基づく監査判断であり、サーバー側の保証を認定するものではない。

## Follow-up

- なし
