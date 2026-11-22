# test-audit-web-batch-024 実行Summary

- Task: test-audit-web-batch-024
- Worker: slot-3
- Attempt: a34d6ed6-1c6e-4e38-b610-aaa75264eb36
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-19T15:24:49.187Z

## 実行結果

静的調査で17宣言・19登録テストを確認。暫定分類は A 14、C 1、U 4、B/D/E/F 0。網羅的な代替テスト比較と基準コミットの実測確認はできていないため、Aの一意性は暫定。テスト実行・変更・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的読取: package.json、.github/workflows/ci.yml、tsconfig.test.json、対象4テストと比較対象: 完了。テストやCIは実行していない。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17 の npm run check → npm test は dist-test/tests/*.test.js を実行するため project-shell-data は対象。 .github/workflows/ci.yml:59-71 はさらに dist-test/tests 配下の深さ2以上の *.test.js を収集して実行し、残る3ファイルも対象。tsconfig.test.json:13 は tests/**/*.ts を含む。これは静的な実行条件の確認であり、CI成功や実際の実行を保証しない。実行状況と検出価値は別軸であり、価値のあるテストも前段失敗なら実行されない。Dに該当すると断定できる事例はない。
- 報告（未検証）: tests/project-shell-data.test.ts:132 — A（暫定）: shared identity/settings access、dashboard、repositories、membership の各呼出し1回と所有者名・セットアップ表示を確認。横断的な初期画面と重複取得の回帰を検出。
- 報告（未検証）: tests/project-shell-data.test.ts:144 — A（暫定）: settings access拒否時にセットアップとリポジトリ連携の案内を表示しない。UIのfail-closed表示であり、サーバー認可の検証ではない。
- 報告（未検証）: tests/project-switcher/interaction.integration.test.ts:145 — C: 展開時のdocument pointerdownリスナー数がstandaloneで1、parent所有で0であることを検査。外側クリックによる実際のdismissは起動せず、イベント登録手法に結び付く。
- 報告（未検証）: tests/project-switcher/interaction.integration.test.ts:186 — A（暫定）: 展開、Escapeで閉じfocus復帰、エンコードされた他Projectへのリンクとnavigation callback後の閉鎖を検査。主要なキーボード・切替フロー。
- 報告（未検証）: tests/project-switcher/interaction.integration.test.ts:268 — A（暫定）: parent所有時のEscapeをpreventDefault/stopPropagationしないことを確認。ただしopen状態の検査はイベント後に再レンダーせず古いtreeを読んでおり、閉鎖回帰を検出できるとは限らない。
- 報告（未検証）: tests/project-switcher/interaction.integration.test.ts:313 — A（暫定）: 既存membershipがある状態で新規作成し、名前送信、エンコード済みURLへの遷移、メニュー閉鎖を確認。
- 報告（未検証）: tests/project-switcher/render.integration.test.ts:41 — A（暫定）: API membershipの現在位置・他Projectのリンク、閉じたtriggerの名前とARIA、loading statusを確認。複数状態と複数assertionを含む1ケース。
- 報告（未検証）: tests/project-switcher/render.integration.test.ts:88 — A（暫定）: membership空と取得失敗を区別し、架空Projectを作らず、失敗時にalertと再試行ボタンを表示。再試行操作自体は検証しない。
- 報告（未検証）: tests/request-center/api.test.ts:30 — A（暫定）: 一覧のpublic/private結合とpreview、作成、会話送信のproject-scoped URL、POST body、trim、CSRF header、応答値を確認する複合契約。
- 報告（未検証）: tests/request-center/api.test.ts:81 — A（暫定）: 別Projectのprivate recordを含む一覧をPROJECT_SCOPE_MISMATCHとして拒否。
- 報告（未検証）: tests/request-center/api.test.ts:93 — A（暫定）: privateRequestsにAPPROVED recordがある応答をINVALID_RESPONSEとして拒否。
- 報告（未検証）: tests/request-center/api.test.ts:105 — A（暫定）: 1登録テスト内で HTTP 403、400、503 を順に実行し、ACCESS_DENIED、REQUEST_INVALID、UNAVAILABLEと元statusへの変換を確認。ループは3登録ではない。
- 報告（未検証）: tests/request-center/api.test.ts:118 — A（暫定）: CSRF情報欠落時に作成と送信の両方でCSRF_TOKEN_MISSINGを返し、fetchが0回であることを確認。
- 報告（未検証）: tests/request-center/api.test.ts:128 — A（暫定）: 別requestのmessage応答を拒否し、同一送信をretryした際にidempotency keyを保持して成功することを確認。
- 報告（未検証）: tests/request-center/api.test.ts:143 — U、パラメータ REQUEST_PLAN_CONTROL_STALE: opaqueな409 bodyをgeneric CONFLICTに変換しreason未設定を検査。互換性意図と他テストの同一境界・故障の重複は未確定。
- 報告（未検証）: tests/request-center/api.test.ts:143 — U、パラメータ DUPLICATE: 同じopaque 409のgeneric CONFLICTとreason未設定を検査。前述と同じ不確実性。
- 報告（未検証）: tests/request-center/api.test.ts:143 — U、パラメータ CONFLICT: 同じopaque 409のgeneric CONFLICTとreason未設定を検査。前述と同じ不確実性。
- 報告（未検証）: tests/request-center/api.test.ts:155 — A（暫定）: 1登録テスト内で REQUEST_RUNNER_UNAVAILABLE と REQUEST_UNAVAILABLE の2種類の503を試し、前者だけRUNNER_UNAVAILABLE reasonがあることを確認。
- 報告（未検証）: tests/request-center/api.test.ts:166 — U: 1登録テストで6 status × 16 withdrawal行＝96入力を検査。statusは REQUEST_INTAKE、CLARIFYING、CONTRACT_DRAFT、AWAITING_REQUESTER_APPROVAL、APPROVED、WITHDRAWN。行は (withdrawnAt, withdrawnFromStatus) の直積 {null, 'not-a-date'} × {null, REQUEST_INTAKE, CLARIFYING, CONTRACT_DRAFT, AWAITING_REQUESTER_APPROVAL, APPROVED, WITHDRAWN, UNKNOWN}。null/nullでは先頭5 status、presentかつpriorが先頭4 statusではWITHDRAWNのみ成功、それ以外はINVALID_RESPONSE。成功時はDTO一致、freeze、余分なfield除外も検査。tests/request-contract-approval.test.ts:52-97 が同じ表を検査するが、getRequestとcreateRequestで異なるAPI境界のためBとは断定できない。
- 報告（未検証）: 静的宣言数と登録数: project-shell-data 2/2、project-switcher interaction 4/4、render 2/2、request-center API 9/11。api:142-153 の3値だけが登録ループであり、api:105、155、166の内側ループは各1ケースの複数入力。
- 報告（未検証）: 分類の根拠と限界: Aは利用者フロー、契約、拒否、retryなどの直接的assertionに基づく暫定判断であり、全suiteに同一境界・結果・故障を検知する代替がないことまでは証明していない。B/Eは具体的な同一境界の代替が確認できず、Fは互換性・動的参照を十分確認できないため付与しない。
- 報告（未検証）: 基準 5583733c9cd364f7ea29028c2b09e6de6e3f7992 は依頼で指定されたもの。利用可能な読み取りツールでは現在のGit HEADを検証していないため、以後の変更の有無は未確認。

## Follow-up

- 現在のHEADを指定baselineと照合し、各A候補について同じ入力境界・観測結果・故障を検知する他テストを精査する。
- opaque 409の仕様・互換性要件とwithdrawal tableの各API境界の独立性を確認してUを再分類する。
