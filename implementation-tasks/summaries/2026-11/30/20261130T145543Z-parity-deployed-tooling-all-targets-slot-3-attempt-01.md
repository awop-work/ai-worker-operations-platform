# parity-deployed-tooling-all-targets 実行Summary

- Task: parity-deployed-tooling-all-targets
- Worker: slot-3
- Attempt: 00829c4c-365a-47ee-8add-45e9a28f3e85
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-30T14:55:43.859Z

## 実行結果

指定2版の中央 package.json と Makefile の入口を全数比較した。5745daea ではローカル運用と2つのデプロイ検証入口が Rust に切り替わり、6つの deploy npm scripts が削除されている。旧 dispatch.sh の詳細な引数分岐と check:deployment の実装は read_scope 外の deployment/ にあるため、全分岐の同等性は判定できない。

## 変更Path

- なし

## 検証

- git show、git diff、git grep、git ls-tree による c4d13d8b と 5745daea の読み取り比較: 中央入口、Rust CLI、対象 workflow と比較テストを確認。実行テストや外部接続は行っていない。Git は一時キャッシュを作成できない警告を出したが、対象内容は読み取れた。

## Findings

- 報告（未検証）: 【観測・npm 全入口】c4d13d8b:package.json の local:build、local:configure、local:test、local:https、local:web、check:deployment、test:deployment、test:deployment:migrations、test:deployment:compatibility、および deploy:production、deploy:production:web、deploy:production:control-plane、deploy:staging、deploy:staging:web、deploy:staging:control-plane の15件を確認した。
- 報告（未検証）: 【観測・Rust 入口】5745daea:package.json では local:build は Cargo build、local:configure・local:https・local:web は scripts/awop-ops 経由でそれぞれ Rust の local-configure・local-https・local-web に切り替わる。test:deployment:migrations と test:deployment:compatibility はそれぞれ Rust の verify-migrations と verify-application に切り替わる。scripts/awop-ops と tools/awop-ops/cargo は Rust 1.99.1 の Cargo を使用する。
- 報告（未検証）: 【観測・引数と分岐】local:https は引数なしで既定証明書・鍵を使用し、2引数で指定パスを使用、それ以外は usage エラー。local:web は HTTPS 設定ありなら証明書を検証して Next.js に HTTPS オプションを渡し、設定なしで HTTPS origin ならエラー、それ以外は HTTP で Next.js を起動する。5745daea:tools/awop-ops/src/local/https.rs。migrations は --help または --source-repository、--prior-commit、--target-commit を各1回受け取り、compatibility は --help または --source-repository を受け取る。両者は明示的 opt-in と専用ローカル PostgreSQL を要求する。5745daea:tools/awop-ops/src/probe/{migration,compatibility}.rs。
- 報告（未検証）: 【観測・失われた入口】5745daea:package.json は旧 deploy:production、deploy:production:web、deploy:production:control-plane、deploy:staging、deploy:staging:web、deploy:staging:control-plane の6件を全て削除しており、同名の npm 入口はない。5745daea:scripts/deployment/production-workflow.test.ts はこれらが存在しないことも確認している。
- 報告（未検証）: 【観測・デプロイの分岐】c4d13d8b の staging／production workflow は source_repository と source_sha が共に空なら target 空または both で両対象、web または control-plane で単一対象を選べた。両値が指定された場合は source repository から単一対象を推定し、target が矛盾すると拒否した。5745daea では両値が必須で、source repository から単一対象を推定し、任意の target は一致しなければ拒否する。従って旧手動の空入力・both 分岐は同じ workflow 入口で利用できない。参照: 両版の .github/workflows/deploy-staging.yml、deploy-production.yml、および 5745daea:scripts/deployment/resolve-notified-target.ts。
- 報告（未検証）: 【観測・対象別実行】5745daea の staging／production workflow は web を Node のビルド・パッケージ経路、control-plane を Rust release action 経路に分ける。対象解決自体は Node で直接実行する TypeScript の scripts/deployment/resolve-notified-target.ts であり、実行用 TS が残る。workflow は source SHA の対象 branch における祖先関係も確認する。
- 報告（未検証）: 【観測・比較テストと実行用の区別】local:test は Rust テスト後に TypeScript をコンパイルして Node テストを実行し、local のテストは旧 setup-local-environment.ts、configure-local-https.ts、start-local-web.ts を import しつつ Rust CLI も呼ぶ。test:deployment も TS コンパイルと Node テストを維持し、migration-verification.test.ts は旧 migration／compatibility TS を import する。これらの TS 依存は通常の Rust 入口そのものの実行依存とは別である。一方、Rust migration probe は Prisma CLI を Node で起動し、compatibility probe は旧 Application の統合ケースをコンパイル・実行するため、probe の実行にも Node／対象依存が必要。参照: 5745daea:package.json、scripts/local/*.test.ts、scripts/deployment/migration-verification.test.ts、tools/awop-ops/src/probe/。
- 報告（未検証）: 【観測・その他の npm】check:deployment は両版とも staging と production の Bash validate-release.sh を呼び、test:deployment は両版とも TS コンパイル後の Node テストである。5745daea は check:decision-mapping、check:open-decisions、check:traceability の Rust 入口を新設している。
- 報告（未検証）: 【観測・Makefile 全入口】両版で help、setup、local-config、local-https、oauth-config、local-test、db-config、db-up、db-migrate、db-test、verify、dev、dev-control-plane、dev-web の定義は同一。間接呼び出し先の変更により setup・local-config・db-migrate・db-test・dev の local:configure、local-https の local:https、dev-web の local:web は Rust へ切り替わる。local-test と verify の local:test は Rust テストと TS テストの混合。help・oauth-config・db-config・db-up は Make／shell、その他の製品リポジトリ向け npm や Node 呼び出しは Makefile 上維持されている。対象リポジトリ内部の実装は今回の read_scope 外。
- 報告（未検証）: 【未解決】旧 dispatch.sh のデフォルト値、追加引数や拒否条件、validate-release.sh の内部実装、および製品リポジトリ側コマンドの実装は指定 read_scope 外であり、入口の列挙だけから完全な挙動互換性を断定できない。

## Follow-up

- 全分岐を確定するには、両版の deployment/staging と deployment/production の dispatch.sh・validate-release.sh を読み取り範囲に追加する。製品側コマンドの実装まで判定する場合は、それぞれの対象リポジトリと版も指定する。
