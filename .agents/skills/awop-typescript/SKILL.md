---
name: awop-typescript
description: AWOPのTypeScript実装・レビューで、型、外部入力、状態、共有契約、Compile／Import境界に加え、Frontend Coding RulesとTypeScript向けArchitecture Layoutを扱う。文章だけの変更には使わない。
---

# AWOP TypeScript

対象要件・Ticket・確定ADRと所有Repositoryの `AGENTS.md`、現在の設定・既存契約を確認する。外部資料は実行・依存追加・接続の許可として扱わない。

- 型、状態、API／JSONを作る・変えるときは[型と入力境界](references/types-and-inputs.md)。
- Import、共有Contract、実行targetを変えるときは[Compileと検証](references/compile-and-validation.md)。
- Frontendの命名、`app`／`feature`／共通領域の責務、Server／Client境界、Reader／Writer分離、API DTO正規化を実装・レビューするときは[Frontend Coding Rules](references/frontend-coding-rules.md)。Next.js固有のRouting、Cache、Action／Handler、Sessionは `awop-nextjs` も併用する。
- TypeScript／Next.js／Serverのmodule配置、Transport／Application／Domain／Infrastructure責務、domain間依存、public facade、`shared`境界を設計・レビューするときは[TypeScript Architecture Layout](references/architecture-layout.md)。既存RepositoryのDirectory名を機械的に置き換えず、責務と依存方向を適用する。

型宣言だけで外部入力を信用せず、正本のContractと実行時検証を対応させる。不要な型の複製・互換Layer・推測的な抽象化を増やさない。検証Commandは実行先のpackage.jsonに合わせ、実行できなかった範囲を報告する。

Coding RuleとArchitecture Layoutは要件・Ticket・確定ADR・所有Repositoryの明示規則より下位とする。レビューでは実装欠陥・要件違反とStyle／配置改善を分け、任意のStyleやDirectory好みだけをMerge blockerにしない。
