# review-g1-web-protocol-deployed-delta 実行Summary

- Task: review-g1-web-protocol-deployed-delta
- Worker: slot-1
- Attempt: 84835b20-58c8-415b-b652-eb6199a13028
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-12-08T00:41:44.894Z

## 実行結果

指定コミットはすべてローカルに存在し、Web と Protocol の履歴および主要な契約差分を照合した。指定された新しい Staging 関連 Summary は作業ツリー上にあるが、登録済み Git 履歴に見つからないため、未コミット差分を除外する条件の下では配布実績と各変更の Rust 側受入を完結して確認できなかった。

## 変更Path

- なし

## 検証

- git merge-base、git log、git diff、git show、git grep（指定リポジトリの Git オブジェクト）: 読み取り専用で実施。追加試験、外部接続、ファイル変更は行っていない。
- git log --all -- 対象の Staging release および current release inventory Summary: 該当ファイルを含むコミットは見つからなかった。ディスク上のファイルは本調査の証拠として使用していない。

## Findings

- 報告（未検証）: 【観測：Web 履歴】08b9f11 は 68adf446 の祖先。移植期間の ancestry は 622b43d（#56 Protocol 固定）、b6fecf2（#57 Staging 通知復旧）、68adf44（#58 Protocol 固定更新）。両端の実ファイル差分は package.json、package-lock.json、.github/workflows/notify-staging-deploy.yml のみで、src の差分はない。Protocol 固定は 11c5bc6 から c0fc610 に変わる。
- 報告（未検証）: 【観測：配布差分】旧 Staging Web 4c61fc2 と M0 08b9f11 の共通祖先は 02bb4762 で別系統。4c61fc2→68adf446 の tree 差分には多数の画面・API 実装差分があり、M0→68adf446 の移植期間差分とは別物。M0 時点の配布基準は spec@1b4d796 の docs/migrations/rust/baseline.json と compatibility-matrix.md に記録されている。旧 Staging との差分全件の業務上の対応照合は未完了。
- 報告（未検証）: 【観測：Protocol 履歴】11c5bc6 と c0fc610 の共通祖先は f438ece。11c5bc6 側には b552ec4、11c5bc6、c0fc610 側には 1baed91（#19）、81074ac（#20）、296bd65（#21）、37b6880（#22）、b597a4c（#23）、c0fc610（#24）があり、11c5bc6 は c0fc610 の祖先ではない。ancestry と実ファイル差分を同一視できない。
- 報告（未検証）: 【観測：公開 export】Protocol の 11c5bc6→c0fc610 で browser-api と common の実ファイル差分はない。c0fc610 の package.json は両 entrypoint を引き続き公開し、Web@68adf446 の src は両方を参照する。runner-api には task-lease-check export と対応 validator が追加されている。公開型・実装ファイルの一致は、新しい成果物全体の実行時互換性を単独で証明しない。
- 報告（未検証）: 【観測：Protocol #23】b597a4c は Rust 側の多数の意味検証と生成 DTO を変更し、schemas/runner/finalizer.schema.json と spec/rules/runner-finalizer.md に Finalizer recovery の READ／CONFIRM 契約を追加する。規則は観測記録を権限や過去の実行結果と区別し、Git 書込みを再実行しないと定める。crates/awop-protocol/src/rules/runner/finalizer.rs と生成 DTO に対応コードは存在するが、指定可能なコミット済み Summary から当該版の実行済み fixture と製品側受入までは確認できなかった。
- 報告（未検証）: 【観測：Protocol #24】c0fc610 の schemas/runner/availability.schema.json と spec/rules/runner-session.md は RECONCILE_PREPARATION を追加する。旧サーバーは未対応要求を拒否し、Runner は RECONCILE にフォールバックしてはならない。生成 Rust DTO は同コミットにあるが、対象 CP／Runner の実装や実行済み fixture は指定された読み取り範囲の証拠から確認できていない。
- 報告（未検証）: 【既存検証の範囲】spec@1b4d796 の docs/migrations/rust/compatibility-matrix.md は旧固定版との共有入力、Browser／Runner 意味検証、Schema、Rust／TypeScript 適合試験と Web の型検査等を記録するが、記載された固定先は a716dbb または 529b060 であり、c0fc610 の #23／#24 を検証済みと推定できない。
- 報告（未検証）: 【提案・未解決】コミット済みの Staging 配布記録と #23／#24 の CP・Runner 側の対応 PR／実行済み fixture の特定が必要。現時点では 68adf446 の実配布成功や、旧 Staging からの全業務差分の Rust 対応完了を断定できない。

## Follow-up

- 対象 Staging release と current release inventory のコミット済み Summary の SHA、または同等のコミット済み証拠を提示してください。
- 旧 Staging→配布先の業務差分と Protocol #23／#24 の製品側対応を完結して照合するため、該当するコミット済み CP／Runner 対応記録または許可する読み取り範囲を指定してください。
