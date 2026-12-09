# review-g1-web-legacy-access-actions 実行Summary

- Task: review-g1-web-legacy-access-actions
- Worker: slot-2
- Attempt: 9fd71bcb-5e44-47f6-bb57-ce11d8ebe645
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-12-08T00:49:16.272Z

## 実行結果

指定範囲の主要な利用経路とRust API契約を静的に照合した。確認した経路では旧版にしかない操作や接続不能な操作を特定していないが、要求・応答の全項目とサーバー側の認可実装は確認できていないため、互換性の断定はできない。

## 変更Path

- なし

## 検証

- git diff 4c61fc2 68adf446 -- 指定されたWebのread scope: 固定コミット間の差分を読み取り専用で確認。追加試験は実行していない。
- git rev-parse HEAD と git status --short -- crates/awop-control-plane/contracts/operations.json: Control Plane登録Repoにecd2b5c7が存在しなかったため、指定された隔離作業ツリーを使用。HEADがecd2b5c7783a90272b9c185aa7400b8d747f93c3で、対象契約ファイルに作業ツリー差分がないことを確認。

## Findings

- 報告（未検証）: 【操作の置換】本人のRunner利用可否変更・登録解除・ペアリングコード発行は現行Webにも残る。current-user/current-user-api.ts:398、:425、:451はそれぞれ同じAPI経路を呼び、RunnerRegistrationRemoval.tsx:71は成功時だけ一覧更新する。例外を結果型へ変更した差が中心で、対象経路の廃止は確認されなかった。Rustのoperations.jsonには登録解除にapplicationSessionとcsrfCookie、ペアリングコード発行にbrowserSessionとcsrfCookieが記載される。
- 報告（未検証）: 【操作の置換】招待の状態取得、確認コード送信・再送、受諾・拒否は現行invite-acceptance/invite-acceptance-api.ts:218-260とInviteAcceptance.tsxに残る。CSRF Cookieがない場合、旧版は直ちに不足を返すのに対し、現行版は本人情報を読み、未ログインとCSRF不足を区別する。受諾についてRustのoperations.jsonはapplicationSessionとcsrfCookieを要求する。
- 報告（未検証）: 【操作の置換】現行project-settings/project-settings-api.ts:1383-1494にはRepository登録・解除、メンバーRole変更、招待発行・取消、Project削除、参加者削除が残る。Project作成の入口もproject-entry/project-entry.tsxに残る。ただし招待取消と追加Role変更はAPI関数の存在を確認しただけで、画面からの実行経路は確認できていない。API関数の存在を利用可能な画面操作とは扱わない。
- 報告（未検証）: 【認可と表示】project-settings/project-settings.tsx:210-221、:700-721、:923-955では、管理画面をProject Adminに限定し、メンバー管理にはMEMBERSHIP_MANAGEも要求し、作成者のRoleを固定表示する。参加者削除の最後のAdmin判定は、旧版の画面内の数え上げからproject-settings-logic.ts:256-270の判定へ移され、送信前にも再評価される。project-settings-api.ts:1485-1490はサーバーのLAST_PROJECT_ADMIN拒否も扱う。これらはクライアント上の制御と拒否処理の確認であり、Rust側の実際の認可執行を証明しない。
- 報告（未検証）: 【表示・回復の差】参加者削除後、現行project-settings/project-settings.tsx:862-879は設定を再取得し、対象者が一覧から消えたことを確認してから成功表示する。取得不能または残存時はエラー表示に戻る。これは単なる文言変更ではなく、成功後の確認と失敗時の利用経路の差である。
- 報告（未検証）: 【確認不足】Rust operations.jsonは操作、宣言された認証方式、応答コードの根拠であり、本文スキーマの詳細、実装済み動作、Project所属・Role・招待状態・削除安全条件の実際の検査までは示さない。requirements/02-project-access.mdはこれらをControl Serverで検査するよう求めるが、今回のread scopeでは実装や実行結果を確認していない。

## Follow-up

- Coordinatorのmethod/path照合に加え、招待取消の画面入口、および各操作の要求・応答本文とRust側の認可・状態遷移を、許可された担当範囲で確認する。
