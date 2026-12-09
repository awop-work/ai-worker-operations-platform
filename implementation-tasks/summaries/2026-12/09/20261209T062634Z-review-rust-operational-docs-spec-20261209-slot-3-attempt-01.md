# review-rust-operational-docs-spec-20261209 実行Summary

- Task: review-rust-operational-docs-spec-20261209
- Worker: slot-3
- Attempt: a9fffad0-b408-48ba-9faa-a87a23599481
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-09T06:26:34.984Z

## 実行結果

作業ツリーの現行手順を、ローカル Git オブジェクト 03311bdb2e9ff1448bf21797e6f99ffef0b361a4 と照合し、Staging 配布と HTTPS 手順に3件の不一致を確認した。レビューは指定範囲全体を網羅できていない。

## 変更Path

- なし

## 検証

- git rev-parse 03311bdb; git status --short（指定範囲）: 対象コミットを確認。README、release-operations、Demo 手順および配布ソースに既存差分がある。指摘した Staging README と staging-https.md に作業ツリー差分はない。
- git show / git grep / git ls-tree と作業ツリー文書の読み取り: 指定コミットの Staging workflow、Rust build action、deploy shell と文書を静的に照合。外部接続、旧コマンド、テストは実行していない。

## Findings

- 報告（未検証）: 【現行手順・P1】deployment/staging/README.md:68-73 は Control Plane 配布で事前検査後に Next.js の `npm run build:web` を実行すると記載する。一方、03311bdb の .github/workflows/deploy-staging.yml:206-212, 228-257, 390-396 は Rust の事前検査用バイナリと release を build-rust-control-plane action で作り、.github/actions/build-rust-control-plane/action.yml:85-94 は Cargo と awop-package-release を実行する。運用者が誤ったビルドや障害調査を行うおそれがある。最小修正は、当該番号付き手順を Rust の事前検査・Cargo build・パッケージングに置き換え、Node の Web 経路は維持すること。
- 報告（未検証）: 【現行手順・P2】deployment/staging/README.md:91-105 は各 Deploy の転送物を awop-node を含む5ファイルとし、すべての事前検査・Deploy が Node を使うと説明する。03311bdb の deployment/staging/deploy.sh:117-134 は Rust では共通4ファイルに Linux awop-ops を加え、Node 系では awop-node を加える。同コミットの deployment/staging/preflight.sh:92-107, 144-146 は Rust 事前検査に awop-ops と awop-db を使う。転送物や checksum の照合時に誤判定し、復旧・調査を妨げる。最小修正は Rust と Web／旧版の payload と事前検査実行物を分けて記載すること。Web や別用途で現役の Node の存在を否定するものではない。
- 報告（未検証）: 【現行手順・P1】docs/dev/staging-https.md:3, 14-22, 37-42 は deployment/staging/Caddyfile を準備物として validate・reload するよう指示するが、03311bdb の deployment/staging の Git tree に Caddyfile は存在しない。実際の検査・更新手順は指定パスで実行できず、利用者が入口設定を確認できない。最小修正は、承認済みの現行 Caddy 設定の所在と実際の運用手順を確認した上で参照を更新し、確認できるまでこの手順を未整備と明示すること。現行 VPS の設定自体は未確認。

## Follow-up

- README、release-operations、Demo・復旧手順の残りと Production 経路を、作業ツリー差分を含めて追加照合する。特に Demo の別リポジトリ実装は本契約の読み取り範囲外のため未確認。
- 実施記録の内容や通知元リポジトリの実装、実環境・CI の稼働状態は検証していない。
