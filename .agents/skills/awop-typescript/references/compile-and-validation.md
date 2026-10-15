# Compileと検証

Import・Compile target・共有Contractを変える場合に使う。Repository分割前の `src/shared`、`tsconfig.runner.json`、全Repository共通のaliasを前提にしない。正確なtargetとCommandは変更先のpackage.json／tsconfig／CIから選ぶ。

| 所有先 | 維持する境界 |
| --- | --- |
| 仕様RepositoryのLocal／Deployment Tooling | `tsconfig.tools-base.json`のNodeNextとemit、相対`.js` Import。製品Runtimeを置かない |
| Web | Browser UIのBundler／no-emitと現在のNext.js設定。Server専用依存をClientへ渡さない |
| Control Plane | Next.js用targetとNodeNextのRepository／Test用targetを区別。既存aliasを使う箇所はBuild後の変換に従う |
| Runner | NodeNext／emit、相対`.js` Import。Next.js／Reactや`@/src/...`を持ち込まない |
| Protocol | 公開entrypointの型・validator・配布内容。ConsumerのRuntime Sourceへ逆依存しない |

NodeNextの相対Importはemit後に解決する`.js` specifierを維持する。`tsc`の`paths`がemitを書き換えると仮定せず、既存の後処理がある場合はそれを使う。`dist`基準のSource Importや独自resolverを追加しない。

Repository内のalias／相対Importは所有先の規約に合わせる。Repositoryを跨ぐSource相対Importをせず、境界間では承認済み固定Commit／ReleaseのProtocol公開entrypointを使う。共有ContractへNext.js・React・Browser専用実装を混ぜない。

変更Moduleを含むTypecheckとTestを選ぶ。公開Contractの変更ではProducerだけでなく影響するConsumerの型検査／互換性を確認する。Import・emit・配布entrypointを変えたら、該当Build／配布物から実際にImportできることも確認する。

全体回帰との分担は[Validation Ownership](../../awop-ticket-delivery/references/validation-ownership.md)。Sourceを読むだけ、no-emitの成功だけ、必須TestのskipだけでRuntimeの解決や互換性を確認済みとしない。
