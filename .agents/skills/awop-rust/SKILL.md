---
name: awop-rust
description: AWOPのRust backend実装・レビューで、命名、HTTP Handler／Use Case／Domain／Repository分離、依存方向、validation、authorization、typed error、DB query、transaction、async境界を扱う。文章だけの変更には使わない。
---

# AWOP Rust

対象要件・Ticket・確定ADRと所有Repositoryの `AGENTS.md`、`Cargo.toml`／workspace設定、既存public contractを確認する。一般的なRust patternよりAWOPの責務境界と既存contractを優先する。

Rust backendを実装・改修・レビューするときは[Backend Coding Rules](references/backend-coding-rules.md)を使う。HTTP transport、application workflow、domain invariant、persistence、authorization、transaction、asyncのうち変更範囲に該当する節だけを読む。

Coding Ruleは要件・Ticket・確定ADR・所有Repositoryの明示規則より下位とする。別architectureを好むだけで変更を要求せず、要件違反、実装欠陥、安全性、authoritative state、transaction整合性など具体的な問題を優先する。
