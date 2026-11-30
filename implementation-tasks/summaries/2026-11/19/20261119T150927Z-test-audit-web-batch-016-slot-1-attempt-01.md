# test-audit-web-batch-016 実行Summary

- Task: test-audit-web-batch-016
- Worker: slot-1
- Attempt: 772424af-7b07-49de-b381-2463f74a73b0
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:09:27.218Z

## 実行結果

静的監査: tests/project-maps/api.test.ts は test 宣言17か所、登録実行ケース18件。主分類は A=17、U=1、B/C/D/E/F=0。A は当該 API 境界で重要な挙動を検出するという判断であり、プロジェクト全体での絶対的な唯一性を保証するものではない。実行状況とテスト価値は別軸であり、価値のあるテストも実行されなければ検出できない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象 test、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連実装・要件・比較テスト: 宣言と動的展開、CI の条件付き実行経路を確認。テスト実行および外部接続は依頼どおり未実施。

## Findings

- 報告（未検証）: 共通根拠: requirements/08-maps.md:130-156 は Repository 単位表示、管理者による開始・確定、読み取り専用の委任、Draft と競合時の停止を定める。ブラウザー側の抑制はサーバー認可の代替ではない。
- 報告（未検証）: CI実行経路: package.json:16-17 の npm test は TypeScript をコンパイルするが Node 実行対象は dist-test/tests/*.test.js の直下のみで、このネストしたファイルは含まれない。続く .github/workflows/ci.yml:62-71 は dist-test/tests の深さ2以上の *.test.js を find で収集し Node で実行する。tsconfig.test.json:13 は tests/**/*.ts を対象とし、先行コンパイルにより対象が生成される構成。CIの前段成功と runner 利用可能性は前提であり、実行実績は未確認。D と断定できない。
- 報告（未検証）: tests/project-maps/api.test.ts:94 A — getPage が Map、role、actor、Runner、選択 Draft と履歴を組み立て、期待する API パスを利用し dashboard を呼ばないことを検出。calls 配列の厳密な順序自体は実装詳細に寄り得るが、DTO と境界確認を主評価とする。
- 報告（未検証）: tests/project-maps/api.test.ts:115 A — role 取得失敗でも選択 Map を返し roleError=UNAVAILABLE、Runner が空で runnerError=null となる。role 失敗を Runner 呼び出しの抑制と合わせて確認する障害時の読み取り経路。
- 報告（未検証）: tests/project-maps/api.test.ts:135 A — repository-2 の明示 query、EMPTY Map、空 graph、Draft 不在と Draft 取得省略を確認し、別 Repository のデータ混入を防ぐ選択境界を検出。
- 報告（未検証）: tests/project-maps/api.test.ts:158 A — 選択 Map の Draft ID から取得した内容の repositoryId が不一致なら draft=null、draftError=INVALID_RESPONSE を返す。Draft 参照の取り違えを検出。
- 報告（未検証）: tests/project-maps/api.test.ts:176 A — 初期分析開始の POST パス・選択 Repository/Runner・CSRF 引数を確認し、STARTED 応答の binding、readOnly、taskId 不在を検出。すべての応答フィールドを検証するわけではない。
- 報告（未検証）: tests/project-maps/api.test.ts:218 A — 同じ開始境界で RESUMABLE と既存 Draft ID を維持し taskId がないことを確認する復帰経路。:176 の STARTED とは異なる応答。
- 報告（未検証）: tests/project-maps/api.test.ts:259 A — edit/transition の呼び出し、edit のパスと expectedVersion、transition の action、CSRF、edit の HTTP 409→VERSION_CONFLICT を確認。題名と異なり reason・content・binding の完全な送信内容や transition の CSRF/パスまでは assertion していない。
- 報告（未検証）: tests/project-maps/api.test.ts:313 A — options の選択なし、Repository/Runner 指定、codeGraphRefresh 指定に対応する query と availability 呼び出し、選択 ID 不一致時の INVALID_RESPONSE を確認。複数入力・複数 assertion を持つ単一ケース。
- 報告（未検証）: tests/project-maps/api.test.ts:337 A — 単一登録ケース内で failed=false/true を反復し、live availability の OFFLINE を使用する場合と 503 で null にする場合を検出。これは2ケースの動的登録ではない。
- 報告（未検証）: tests/project-maps/api.test.ts:351 A — 単一登録ケース内で (403, ACCESS_DENIED)、(404, NOT_FOUND)、(409, STATE_CONFLICT)、(503, UNAVAILABLE) を反復し、options API の失敗分類を確認。4登録ケースではない。
- 報告（未検証）: tests/project-maps/api.test.ts:358 A — D0 fixture を選択 repo-z / runner-a で読み、全体 DTO の保持と live availability が得られない場合の null を確認。tests/project-maps/logic.test.ts:315-318 の parser 単体は同じ取得・availability 境界ではないため B としない。
- 報告（未検証）: tests/project-maps/api.test.ts:365 A — nested Runner ID の欠落、null、runner-other の3入力を単一ケースで反復し API が INVALID_RESPONSE を返すことを確認。tests/project-maps/logic.test.ts:315-338 に類似の parser 不正入力はあるが、API が例外を返り値に変換する境界が異なる。
- 報告（未検証）: tests/project-maps/api.test.ts:379 A — reason=null の edit、SUBMIT、CONFIRM の計3リクエストで wire body から reason プロパティが省略されることを確認。各 body の他フィールドや個別パスはこのケースでは検証しない。
- 報告（未検証）: tests/project-maps/api.test.ts:396 A — 動的登録 MEMBER reads persisted Map progress without Admin options or personal Runner information。role、保存済み progress、空 Runner、getMap のパスを確認し、admin/personal Runner 読み取りを禁止する。
- 報告（未検証）: tests/project-maps/api.test.ts:396 A — 動的登録 VIEWER reads persisted Map progress without Admin options or personal Runner information。同一 assertion を VIEWER role で確認。登録パラメータは MEMBER と VIEWER の2値。
- 報告（未検証）: tests/project-maps/api.test.ts:417 A — options の transport が Error('INVALID_RESPONSE') を throw しても UNAVAILABLE を返し、解析結果不正と混同しない。
- 報告（未検証）: tests/project-maps/api.test.ts:422 A — draft edit の正常 transport・不正 DTO を INVALID_RESPONSE、同じ文字列を持つ transport 例外を UNAVAILABLE と区別する。:417 は別メソッドの入力境界。
- 報告（未検証）: tests/project-maps/api.test.ts:433 U — getMap の transport が access-denied 風のメッセージと例外を投げる descriptor trap を持つ Proxy を throw しても UNAVAILABLE。実装 src/app/project-maps/project-maps-api.ts の transport catch に関連するが、この特殊な例外形状の重要性または同一境界を検出する安定した代替は確認できず、A/C/B を断定しない。
- 報告（未検証）: 登録数の詳細: 静的 test 呼び出し17か所のうち :396 が role 2値で展開され18ケース。:337、:351、:365 のループは test 本体内部の反復で登録数は増えず、途中の assertion 失敗時は残りの値は実行されない。
- 報告（未検証）: 基準は依頼で指定された 5583733c9cd364f7ea29028c2b09e6de6e3f7992。今回確認した提供コンテキストに後続変更の証拠はないが、Git の現在 HEAD や作業ツリーは別途検証していない。

## Follow-up

- なし
