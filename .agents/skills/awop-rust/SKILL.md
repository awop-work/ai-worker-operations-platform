---
name: awop-rust
description: AWOPのRust backend実装・レビューで、命名、HTTP Handler／Use Case／Domain／Repository分離、Architecture Layout、依存方向、validation、authorization、typed error、DB query、transaction、async境界を扱う。文章だけの変更には使わない。
---

# AWOP Rust

対象要件・Ticket・確定ADRと所有Repositoryの `AGENTS.md`、`Cargo.toml`／workspace設定、既存public contractを確認する。一般的なRust patternよりAWOPの責務境界と既存contractを優先する。

- Rust backendの命名、HTTP transport、application workflow、domain invariant、persistence、authorization、transaction、asyncの実装・レビューでは[Backend Coding Rules](references/backend-coding-rules.md)を使う。
- module／crate配置、Transport／Application／Domain／Port／Infrastructure／Composition責務、visibility、cross-domain依存、`shared`境界を設計・レビューするときは[Rust Architecture Layout](references/architecture-layout.md)を使う。既存Repositoryのmodule名やcrate構成を機械的に置き換えず、責務と依存方向を適用する。

Coding RuleとArchitecture Layoutは要件・Ticket・確定ADR・所有Repositoryの明示規則より下位とする。別architectureを好むだけで変更を要求せず、要件違反、実装欠陥、安全性、authoritative state、transaction整合性など具体的な問題を優先する。
