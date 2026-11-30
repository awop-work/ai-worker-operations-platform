# test-audit-spec-batch-005 実行Summary

- Task: test-audit-spec-batch-005
- Worker: slot-3
- Attempt: 7ee3982d-3424-4f1b-9fe9-08fd693eccc4
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-19T14:49:06.502Z

## 実行結果

静的調査の結果、対象は test 宣言7件、登録される実行時テスト7件。主分類は A 7件、B/C/D/E/F/U 各0件。ループは登録を増やさず、各テスト内部で複数入力を検証する。実行状況とテストの価値は別軸であり、A判定はCIでの実行を意味しない。テスト実行・外部接続・ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的確認: 対象テスト全文、package.json、workflow検索、関連テストおよび正式Ticket: 7宣言・7登録を確認。ループ内の入力は個別に記載。テスト実行は契約上禁止のため未実施。

## Findings

- 報告（未検証）: 根拠: implementation-tasks/05-local-runner/tickets/AWOP-05-10-R17-local-https-startup.md:20-25 はHTTPS切替、既存設定保持、証明書検証、秘密情報非出力、失敗時復元を要求する。README.md:113-117 は利用者向け切替を記述する。
- 報告（未検証）: scripts/local/configure-local-https.test.ts:49 — A: HTTPS CLI preserves safe refusals and suppresses unknown error details。余分な引数で終了1・無出力・usage、壊れた設定で終了1・一般化されたstderrを検証し、安全なCLI拒否と秘密情報を含み得る内部エラーの非露出を捉える。
- 報告（未検証）: scripts/local/configure-local-https.test.ts:68 — A: switches only local origins, preserves configuration and keeps HTTPS through local-config。両origin以外の内容とmode維持、設定ファイル権限、local-config後のHTTPS維持、Web起動引数、再実行の冪等性、証明書削除後の拒否を検証。snapshotのループはファイルごとのassertであり別テストを登録しない。setup-local-environment.test.ts:322はHTTPS origin保持を別入口で検証するが、切替・権限・起動引数・冪等性の同じ境界を代替しない。
- 報告（未検証）: scripts/local/configure-local-https.test.ts:96 — A: rejects unprotected settings before writing, including Web ignore exceptions。4入力は spec: 空、control-plane: [local path omitted] .envのみ、web: .env*と!.env.local。いずれも拒否、既存snapshot保持、HTTPS設定未作成を検証し、その後webの.env*で成功する。実Gitのignore判定を含む設定情報保護の境界であり、ループ内は別登録ではない。
- 報告（未検証）: scripts/local/configure-local-https.test.ts:121 — A: rejects missing, invalid, expired, mismatched, and out-of-scope certificates before writing。5入力は欠落証明書、不正PEM、期限切れ、別鍵との不一致、localhostのみのSAN。それぞれ拒否・snapshot維持・設定未作成を検証。さらに有効期間の開始直前と終了時点、緩い鍵mode、鍵シンボリックリンクを検証する。opensslで生成した実証明書を使うが、同じ実境界を残した上で代替できるunit testは確認できずEとはしない。
- 報告（未検証）: scripts/local/configure-local-https.test.ts:167 — A: restores all previous bytes and modes if a later update fails。rename注入の2入力は2回目にError、3回目にError形オブジェクトを投げ、一般化エラー、既存ファイル内容・mode復元、設定未作成、tmp不残存を検証。さらに既存HTTPS設定の置換途中3回目失敗で従来設定のバイトを保持する。注入回数は実装境界に依存するが、復旧結果を実ファイルで確認している。
- 報告（未検証）: scripts/local/configure-local-https.test.ts:194 — A: rejects repository and existing origin/credential inconsistencies without updates。Web origin不一致の拒否とsnapshot保持、続いて資格情報の不整合拒否とその内容保持、wrong-repository拒否を検証する。setup-local-environment.test.ts:179-193はlocal-config入口のorigin不一致を検証するが、HTTPS切替入口と他の前提条件を代替しない。なお最後のrepository拒否は先行の不整合を残した状態でのassertであり、他の条件との独立性には限界がある。
- 報告（未検証）: CI: package.json:11-14 は local:test でコンパイル後 scripts/local/*.test.js をnode --testで実行する。確認した .github/workflows/deploy-staging.yml:44-53 と .github/workflows/deploy-production.yml:44-53 は deployment check/testを呼び、local:testを直接呼ばない。両workflow全体の文字列検索でも local:test は見つからなかった。別のCI設定や間接呼出しの完全な不存在、過去・現在の実行結果は未確認であり、CI未実行をDと断定しない。
- 報告（未検証）: ベースラインは指定された9ce6c95782272b3110f01dba66837512eb1d3738。提供された開始時のcommit表示は短縮ID 9ce6c957と一致するが、現在のHEAD・対象ファイル差分を独立検証する手段を使用しておらず、その後の変更の有無は未確認。

## Follow-up

- CIのlocal:test実行を別の仕組みで行っている場合は、その設定または実行記録を確認する。
- 必要なら現在のHEADと対象ファイルのベースライン差分を読み取り専用で検証する。
