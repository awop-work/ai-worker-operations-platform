# test-audit-control-plane-batch-151 実行Summary

- Task: test-audit-control-plane-batch-151
- Worker: slot-2
- Attempt: 88a17b38-7e85-4f97-a950-52de423762f8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:07:34.493Z

## 実行結果

静的監査の結果、test宣言は16件、登録されるNode testケースも16件。主分類はA 11件、D 3件、U 2件、B/C/E/F各0件。Dの3件はCI実行対象から外れている一方、検出価値はA相当と評価する。テスト実行・ファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的なソース・tsconfig・package.json・CI workflow・テストランナーの確認: 実行なし。CIへの組込みは設定から推定し、実際のテスト成否や実行履歴は検証していない。

## Findings

- 報告（未検証）: 基準: developの参照は指定された926772ffe2e8b13644de942190671860012db6c7と一致。これはHEAD参照の静的確認であり、作業ツリーの差分確認ではない。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 のcheckは RUN_DATABASE_INTEGRATION=0 で npm run check を起動。package.json:51-53, tsconfig.control-plane-tests.json:61-71 は1つ目のファイルをビルドし、scripts/quality/run-compiled-tests.ts:44-60,71-85,119-125 がコンパイル済み .test.js を発見・実行する。database-gate-test-paths.ts:11-13,141-153 の除外はintegration対象なので、このunitファイルは除外されない。ただし実際のCI成功・実行履歴は未確認。
- 報告（未検証）: CI: 2つ目のファイルは tsconfig.control-plane-tests.json:38-75 の明示対象に含まれない。tests/unit/awop-*.test.ts はunit直下のみ、同:70は別ディレクトリを個別指定。tsconfig.repository-maintenance.json:28-37、tsconfig.repository-remaining.json:33-104にも対象がなく、対象testへの参照も見つからなかった。クリーンなCIビルドでは対応するtest.jsが作られず実行されない。既存の古いdistがある環境では静的に実行を否定できない。
- 報告（未検証）: ケース一覧（以下のRは tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts、Wは tests/unit/awop-09-22-c3-d1/cli-task-waiting-state.test.ts）:
- 報告（未検証）: R:62 A — 認証済みprincipalとrequestをqueryに渡し、成功結果のtask projectionを返す。受渡しの検査はmockだが、観測結果も検証する。
- 報告（未検証）: R:79 A — ownerUserId不一致でIDENTITY_UNAVAILABLE、tasksなし、query呼出しなし。本人以外へのprojection露出を防ぐ境界。
- 報告（未検証）: R:102 A — projection例外をTASK_READ_UNAVAILABLEに変換しtasksを返さない。内部障害時のfail-closedを検出する。
- 報告（未検証）: R:119 A — read HTTP routeがBearer値とrunnerId/sessionId/restoreGenerationを認証portに渡し、成功時200とSUCCEEDEDを返す。実認証ではなく配線の検査。
- 報告（未検証）: R:156 A — 認証依存先例外時に503、read query未呼出し。認証不能時の読み取り禁止を検出する。
- 報告（未検証）: R:185 A — claim routeの認証nullで401、認証エラーbody、claim未呼出し。readとは異なるmutation入口を保護する。
- 報告（未検証）: R:202 A — read routeの認証nullで401、認証エラーbody、query未呼出し。
- 報告（未検証）: R:216 U — 不正versionで400かつ認証未実行。公開入力拒否は検査するが、認証前のparse順序が契約上必須かは確認できず、低価値な内部順序としても断定しない。
- 報告（未検証）: R:241 A — 認証ヘッダー欠落/不正で401、session不一致で401、認証・readの呼出しを抑止。getter取得の厳密なイベント順はprivateな実装詳細であり、セキュリティ上の観測と価値が重なる。単一test内ループのヘッダー値はundefinedと'Bearer invalid'で、追加の単独ケース登録ではない。
- 報告（未検証）: R:281 A — production queryの5条件を1 test内で検査し、REPEATABLE READ指定、transaction中断、拒否reason、task/queue未読を確認。条件は generation=null/runner=null/binding=null→SESSION_STALE、runner=null/binding=null→IDENTITY_UNAVAILABLE、binding=null/membership=null→RUNNER_BINDING_UNAVAILABLE、membership=null→PROJECT_ACCESS_DENIED、permission=null→PROJECT_ACCESS_DENIED。前段拒否時のmembership/permission未呼出しと優先順位も検査。mock transactionなので実DBの分離・rollbackを証明しない。
- 報告（未検証）: R:329 A — 1 test内の2反復: reasonCode未設定のDB例外→TASK_READ_UNAVAILABLE、reasonCode=SESSION_STALE→SESSION_STALE。双方でmock transaction中断と秘密詳細を含まない結果を検査。追加ケース登録ではない。
- 報告（未検証）: R:353 A — production queryで有効なgeneration、runner、session、binding、membership、permissionと空task/queueの場合、SUCCEEDED/tasks=[]を検証。mock DBであり実DBの保証ではない。
- 報告（未検証）: R:372 U — 空ownerUserIdをIDENTITY_UNAVAILABLEとして拒否し、queryを行わずread-only transactionが正常終了することを検査。認可拒否自体は重要だがtransaction完了の必要性と既存保護との重複は未確定。
- 報告（未検証）: W:8 D（価値A相当） — DECISION_REQUESTを正式WAITING情報に写像し、prompt/choicesを返さない。runnerReason、reason、nextOperator、releaseAction、releaseConditionを検査する。CI未登録を理由にDとし、検出価値の低さとは混同しない。tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:473-531は実DB経由の関連フローだが入力・検査境界が異なるためBとはしない。
- 報告（未検証）: W:33 D（価値A相当） — CLI_SESSION_UNAVAILABLEおよびCLI_SESSION_STALEの両方をRUNNER_RECONNECT/RECONNECT_RUNNERへ変換し、前者のreleaseConditionに生のlocal pathが出ないことを検査。2入力は1 test内の複数assertion。
- 報告（未検証）: W:52 D（価値A相当） — 理由なし、矛盾する2理由、eventKind=PROGRESSの各入力をrunner-cli-waiting-invalidで拒否する。3入力は1 test内の複数assertion。
- 報告（未検証）: 宣言・登録数: R 13件、W 3件。test登録を行うループやdata-driven registrationはなく、R:264、R:289、R:330のループはそれぞれ既存の1登録内の2、5、2反復。失敗すると後続反復は実行されない。W:33とW:52も複数入力だが各1登録。
- 報告（未検証）: B/E候補は採用しない。例えば tests/integration/awop-09-22-c2-d1/task-read.test.ts:482-583 は実DB上のbinding、membership、sessionとread-onlyの関連検査を持つが、R:281のmock入力・denial優先順位・query未呼出しまで同じ故障を検出すると確認できず、代替と断定できない。Fのobsolete/unreachableを裏付ける互換性・動的参照の十分な証拠もない。

## Follow-up

- Wの3件を通常CIのコンパイル対象に追加するか、既存CI以外に意図した実行経路があるか確認する。
- R:216の入力検証と認証の順序、R:372のtransaction正常終了が維持すべき契約か、正式要件または所有者に確認する。
