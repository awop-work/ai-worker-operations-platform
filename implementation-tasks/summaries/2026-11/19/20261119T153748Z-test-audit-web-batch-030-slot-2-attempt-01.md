# test-audit-web-batch-030 実行Summary

- Task: test-audit-web-batch-030
- Worker: slot-2
- Attempt: 889b13e8-f02a-457a-946f-ef134d5dedd6
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-19T15:37:48.223Z

## 実行結果

静的調査で14宣言・登録時の動的展開なしの14 runtimeケースを確認。暫定分類はA 9、U 5、B/C/D/E/F 0。Uは契約の正当性や他テストとの同一境界・一意性を十分に立証できなかったケース。テストは実行していない。指定baseline以降の変更の有無は検証できていない。

## 変更Path

- なし

## 検証

- 静的閲覧: package.json、.github/workflows/ci.yml、tsconfig.test.json、tsconfig.test-render.json、対象3ファイル、実装および関連要件: 完了。テストやCIは実行していない。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17 はTypeScriptをコンパイルし、トップレベルの dist-test/tests/*.test.js をnode --testで実行する。tests/session-activity.test.ts はその対象。 .github/workflows/ci.yml:59-71 はnpm run check後、dist-test/tests の2階層目以降の *.test.js をfindして実行するため、task-assignmentの2ファイルも、先行チェックとコンパイルが成功すれば対象。実行されたという証拠ではない。実行状態とテスト価値は別軸で重複しうる。Dを断定できる実行不能条件は見つかっていない。
- 報告（未検証）: 登録数: session 3宣言/3ケース、assignment API 9宣言/9ケース、interaction 2宣言/2ケース。いずれもtest()呼び出しの内部でのforループであり、パラメータ別の独立登録ではない。
- 報告（未検証）: tests/session-activity.test.ts:7 A — 有効CSRFで同一オリジンのactivity POST、header、同時刻の抑制、時間経過後の次操作での再送を観測。時間を進めても呼び出しなしとのassertは実時計時やイベント配線におけるポーリング不在を証明しない。
- 報告（未検証）: tests/session-activity.test.ts:26 A — cookieが空、不正値invalid、同一名の重複の3入力で送信しないことを確認。1テスト内3反復。
- 報告（未検証）: tests/session-activity.test.ts:33 A — 未完了リクエストを重複させず、失敗後の後続操作で再試行する回復を確認。実際のtimerやネットワークは使わない。
- 報告（未検証）: tests/task-assignment/api.test.ts:12 A — 自己割当POSTのexpectedVersion・assigneeUserId、CSRF、same-origin credentials、返却receiptとcurrentUserIdを検査。callsのpathは記録するがその値はassertしていない。
- 報告（未検証）: tests/task-assignment/api.test.ts:28 A — 409のRUNNER_UNAVAILABLEとretryAtを保持し、コードを直接表示せず利用者向け対処と時刻を提示。requirements/06-task-assignment.md:33,43 に根拠。
- 報告（未検証）: tests/task-assignment/api.test.ts:43 A — 2件の割当リクエストを逆順で解決し、RUNNER_UNAVAILABLEとQUEUE_FULLが混線しないことを確認。
- 報告（未検証）: tests/task-assignment/api.test.ts:62 A — DEPENDENCY_INCOMPLETE、QUEUE_FULL、未知コードの対処表示と未知コード非露出を確認。3入力は1テスト内の逐次呼び出し。
- 報告（未検証）: tests/task-assignment/api.test.ts:92 U — 別project/task、version -1・0.5・MAX_SAFE_INTEGER+1・NaN・Infinity・文字列・undefined、currentUserId 空・空白含み・513文字・null、assignee undefined・配列・不正ID・空白名・数値名を拒否。null/配列payloadの失敗とversion 0/MAX_SAFE_INTEGER・512文字ID・有効personの受理も確認。公開DTO検証として価値があるが、個々の制約が正式契約か、他の同一境界テストが代替可能か未確認。
- 報告（未検証）: tests/task-assignment/api.test.ts:118 U — 候補の空配列と順序保持、null・オブジェクト・null要素・空白名・同一userId重複の拒否を確認。候補の要件と同一境界の他テストとの重複は未確定。配列identityのassertは値に加え実装詳細も固定する。
- 報告（未検証）: tests/task-assignment/api.test.ts:128 U — receipt undefined・配列・不正executionId・空ID、3 capabilityの型違い、disabledReason欠落/未知/編集可能時のALREADY_STARTED・FORBIDDENを拒否。canEdit=false時のdisabledReason null/ALREADY_STARTED/FORBIDDENとDUPLICATE receipt、512文字IDを受理。個別DTO制約の正式契約と代替テストを未確認。
- 報告（未検証）: tests/task-assignment/api.test.ts:146 U — 409でnull・配列・空object・別error、reasonCode undefined/null/数値/空/空白、retryAt undefined/数値/空/不正日付を一般的な409表示へフォールバック。HTTP結果は利用者に意味がある一方、bodyUsed・元responseのjson読み回数・thisは内部実装への依存を含み、同一障害を別テストが検出するか未確認。
- 報告（未検証）: tests/task-assignment/api.test.ts:171 U — status 200/400/403/500と、409のclone例外/json例外/不正JSONを確認。409障害時のHTTP fallbackは回復動作だが、non-409でcloneしないこととbodyUsedは内部手段の固定を含む。混合ケース全体の一次分類は保留。
- 報告（未検証）: tests/task-assignment/receipt.interaction.test.ts:42 A — 保存前の自己受領説明、二重submitの1回送信、正しいversion、保存通知、受領成功表示と実行開始誤表示の不在、および既に自己割当済みで未受領の場合の受領操作を確認。requirements/06-task-assignment.md:29-33。shimによる疑似renderであり実ブラウザーの保証ではない。
- 報告（未検証）: tests/task-assignment/receipt.interaction.test.ts:78 A — 受領拒否時のalertとRunner回復案内、canReceiveSelf=falseでの説明・disabled・送信抑止を確認。これはUI動作でありサーバー認可の検証ではない。requirements/02-project-access.md:103-107。
- 報告（未検証）: B/Eの候補を断定していない: 同一入力境界・観測結果・障害をカバーする具体的な代替テストを十分に確認できていない。Fも互換性や動的参照の検証不足により断定しない。分類はテスト単位の一次分類であり、個々のassertの価値は混在する。

## Follow-up

- Uの5ケースについて、正式Browser API契約と関連テストを照合し、完全に一致する代替テストがあればパス・行とともに再分類する。
- 必要ならbaseline 5583733c9cd364f7ea29028c2b09e6de6e3f7992と現在の対象ファイルの差分を読み取り専用で確認する。
