# portproof-installed-dist-calls 実行Summary

- Task: portproof-installed-dist-calls
- Worker: slot-3
- Attempt: 7f732ddc-77d9-4a49-8283-fdbe4920a89f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T12:03:00.204Z

## 実行結果

指定された範囲内では、旧Runnerの通常install経路がdistributionの検証を使うことと、注入されたmigratorを実行できるupdate APIが存在することを確認した。一方、変換ヘルパー本体と配布物への収録方法がread scope外のため、旧利用者がv1/v2変換を実際に起動できた入口や、Rust側との完全な対応関係は判定できない。

## 変更Path

- なし

## 検証

- git ls-tree、git grep、git show による指定commitとread scopeの静的調査: 実施。テストやプログラムの実行、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測: 84ab9b8のsrc/installation/installation-lifecycle.ts:520-550はinstall/updateの準備時にpackaging/release.jsのverifyRunnerDistributionを既定verifierとして呼び、release manifestを読み取る。src/runtime/cli.ts:731-741,918とsrc/runtime/main.ts:1200-1204,1289-1293はCLIのinstallをこのinstallerに接続し、src/runtime/main.ts:1375-1380はAppのinstall経路も同じinstallerへ接続する。これだけではv1/v2変換の呼び出しは示されない。
- 報告（未検証）: 観測: 84ab9b8のsrc/installation/installation-lifecycle.ts:498-516,618-651のupdate APIはstateMigratorを受け、snapshot後にmigrateを呼ぶ。未指定なら失敗する。src/runtime/installation-composition.ts:28,58,109,113-133は外部から与えられたmigratorをupdateへ渡せるが、指定範囲の本番コードではこのcompositionの呼び出し元を確認できなかった。tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:370-373,416-475の注入例はテスト用であり、特定のv1/v2変換ヘルパーが通常利用者に配線されていた証拠ではない。
- 報告（未検証）: 観測: 84ab9b8のpackage.json:4,18-20はprivate packageで、release:bundle、release:verify、release:sign-notarizeをpackaging/release.jsに接続する。.github/workflows/runner-release.yml:118-136はrelease工程でそれらを呼ぶ。tests/unit/awop-05-10-c0-distribution-signing.test.ts:32-34はdistribution/manifest.jsのparserを直接importするテスト例である。これらからdistribution/local-stateの変換がpackaging工程や署名済みRunnerから呼ばれるとは結論できない。
- 報告（未検証）: 観測: f25d5bcのcrates/awop-runner/src/main.rs:302-313はCLI installを、同:358-372はApp onboarding install/updateをRust installation APIへ接続する。crates/awop-runner/src/installation/install.rs:6,74-90はrelease crateのmanifest読取と署名検証を使う。crates/awop-runner/src/installation/update.rs:57-60は互換v1/v2 stateについて移行を行わないと明記する。これらはinstall/update経路の証拠であり、変換ヘルパーの完全な機能対応を示すものではない。
- 報告（未検証）: 未解決: 旧distributionのmanifest、verifier、local-stateのexport一覧と各呼び出し、packaging内部の依存関係、署名済み配布物内での直接import可能性、f25d5bcの対応release crateの公開範囲は、指定scope外の実装を読めないため未確認。private指定だけで、配布済みファイルを使う外部利用が不可能だったとは判断できない。

## Follow-up

- 完全な判定には、runnerのdistribution/、packaging/、f25d5bcの対応するrelease crate、および配布物への収録を定義するファイルをread scopeへ追加してほしい。
