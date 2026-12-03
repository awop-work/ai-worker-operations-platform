# AWOP-09-21-C13-D1 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T08:02:59Z

## 実行結果

固定 Runner 契約に従い、同じ Project、依頼、Runner Session、世代、Contract と Map の証跡に結び付く仕様意図判定を既存テーブルへ保存する。内容が一致する再送は既存行を返し、Operation の再利用で内容が変わった場合は拒否する。

## 変更Path

- `crates/awop-control-plane/src/lib.rs`
- `crates/awop-control-plane/src/specification_intent_review_store.rs`
- `crates/awop-control-plane/src/conversation_legacy_digest.rs`

## 検証

- 隔離 PostgreSQL で新規保存、同一内容の再送、異なる内容の拒否、古い依頼版の拒否を確認。
- 旧 TypeScript の Runner serializer から得た代表2件の SHA-256 と Rust が一致。オフラインで workspace の書式、Clippy、既定のテスト127件が成功。

## Findings

- JSONB のキー順をそのまま使うと、旧版で保存したハッシュと一致しない。旧 serializer のフィールド順を使う。
- 上記の検証は判定の永続化まで。

## Follow-up

- Runner の結果受信と依頼者への質問、再承認または競合審査への接続を検証する。
