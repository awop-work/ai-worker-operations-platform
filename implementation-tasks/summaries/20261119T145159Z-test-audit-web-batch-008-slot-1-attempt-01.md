# test-audit-web-batch-008 実行Summary

- Task: test-audit-web-batch-008
- Worker: slot-1
- Attempt: 313d5c9f-d532-406c-945f-7a462fe3b501
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:51:59.819Z

## 実行結果

静的調査の結果、対象は宣言12件・実行時テスト12件。一次分類はA:11、U:1、B/C/D/E/F:0。ループ内の検証は別テストとして登録されない。実行状況とテストの価値は別軸であり、重なりうる。テスト実行や外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、API/logic実装、package.json、tsconfig.test*.json、.github/workflows/ci.yml、関連要件と関連テスト: 完了。実行テスト0件。CI実行は設定上の経路のみを評価し、実績は未検証。

## Findings

- 報告（未検証）: CI実行経路: package.json:16-17 は tests/**/*.ts を tsconfig.test.json:13 に従ってコンパイルするが、最初の node --test は dist-test/tests/*.test.js の直下のみを対象とする。その後 .github/workflows/ci.yml:59-71 は、先行チェック成功時に dist-test/tests の2階層目以降の *.test.js を find で収集し実行するため、対象2ファイルの出力は静的には後段に含まれる。tsconfig.test-render.json:10 は追加のTSXをコンパイルする設定で、先行コンパイル済みのTS出力を収集する経路を置き換えない。CIの実際の成功・実行履歴は未確認。Dに該当する不実行条件は確認できない。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:16 — A — unexpected errors cannot masquerade as authenticated API results。認証エラーを模した例外をGETとPOSTで投げても、それぞれ read/accept の UNAVAILABLE になることを検証し、例外文字列やcauseから認証状態を誤判定する故障を検出する。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:54 — A — invite API parses the minimal status and calls same-origin endpoints。PENDINGと期限だけを返し余分なProject名を落とすこと、tokenのURLエンコード、GET・送信・再送・受諾・辞退のpath/body/CSRF、コードtrimと正常応答を検証する。requirements/02-project-access.md:55-60 の参加前の情報制限と招待操作に関係する。呼出順の完全一致だけは私的な順序詳細も含むが、同一テスト内の契約検証の価値とは分離して評価する。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:103 — A — invite API rejects malformed responses without exposing project data。不正な期限を INVALID_RESPONSE にし、期限欠落はnullに正規化し、projectNameを返却しない。requirements/02-project-access.md:60 の情報制限に対応する。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:114 — A — invite API maps server failures to recoverable UI errors。read 401→UNAUTHENTICATED、accept 404→CODE_INVALID、send-code 429→RESEND_LIMIT、send-code 403→UNAUTHENTICATEDを、operation/statusを含めて検証する。異なる故障入力と回復経路を一件にまとめたテスト。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:148 — A — an authenticated browser with a missing CSRF cookie cannot mutate the invitation。認証確認成功・CSRF欠落時に CSRF_TOKEN_MISSING を返し、/api/auth/me のGETだけでPOSTしないことを検証する。サーバ認可そのものを検証するものではない。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:155 — A — invalid invitation input is rejected before any request。スラッシュ入りtokenのread/sendを INVALID_URL、空白コードのacceptを CODE_REQUIRED とし、リクエストなしを検証する。最後のケースは無効tokenと空白コードが同時なので、空白コード単独の入力条件を証明するものではない。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:164 — A — a missing CSRF token preserves an identity check failure without mutating。CSRF欠落時のidentity GET 403が decline の ACCESS_DENIED として維持され、POSTされないことを検証する。:148 のidentity成功とは入力・結果が異なる。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:174 — A — invite acceptance distinguishes login requirements from CSRF failures。1登録テストの内部ループで [INVITE_ACCESS_DENIED, UNAUTHENTICATED]、[AUTH_CSRF_REJECTED, CSRF_REJECTED] を検証し、両方HTTP 403でも異なる回復結果になることを実Browser API clientと偽fetchで確認する。途中のassert失敗時は後続反復に到達しない。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:188 — A — existing membership is explained without marking the invitation as used。HTTP 409/INVITE_ALREADY_MEMBERをALREADY_MEMBERに変換し、一般的な使用済み扱いと区別する。名前とは異なり、サーバの招待データが実際に未使用のままであることは検証しない。
- 報告（未検証）: tests/invite-acceptance/api.test.ts:197 — A — a fresh unauthenticated browser gets a login requirement before any invitation mutation。1登録テストの内部ループで sendConfirmationCode、resendConfirmationCode、acceptInvite、declineInvite の4操作を実行し、各UNAUTHENTICATEDと4回のGET /api/auth/meのみを確認する。実サーバ認可やDB非変更を検証するものではない。
- 報告（未検証）: tests/invite-acceptance/logic.test.ts:11 — A — invite status helpers keep non-pending states terminal。PENDING/ACCEPTEDの画面状態、INVALID_INVITE→INVALID、INVITE_ALREADY_USED→USED、INVITE_REVOKED→REVOKED、CODE_INVALID→nullを検証する。招待状態と回復可能なコード誤りの区別は requirements/02-project-access.md:55-58、requirements/12-acceptance-scenarios.md:267-269 に関連する。すべての非PENDING状態を網羅するわけではない。
- 報告（未検証）: tests/invite-acceptance/logic.test.ts:20 — U — confirmation code normalization and recovery copy are explicit。前後空白のtrimと内部空白維持、null→空文字、CODE_INVALID/RESEND_LIMIT/UNAVAILABLEの回復文言の一部を確認する。復帰案内に利用者価値はあるが、特定の正規表現とnull入力の必須性、同一境界・同一故障を検出する代替の有無は確認できず、A/B/Cを断定しない。
- 報告（未検証）: 重複候補: tests/invite-acceptance/render.integration.test.ts:420, :484, :518 は読込再試行やコードエラー・再送制限の表示を検証するが、スタブAPIからUIへの境界であり、対象APIテストと同じHTTP入力・変換故障を検出する代替とはいえない。B/Eは具体的に同じ境界・結果・故障を検出する代替を確認できず付けていない。Fも互換性・動的参照を含め到達不能または廃止済みと立証できず付けていない。
- 報告（未検証）: 基準コミットは依頼で 5583733c9cd364f7ea29028c2b09e6de6e3f7992 と指定され、提供された開始時git statusの短縮HEAD 5583733 と一致する。調査時点の実HEADや後続変更の有無は確認できていない。

## Follow-up

- なし
