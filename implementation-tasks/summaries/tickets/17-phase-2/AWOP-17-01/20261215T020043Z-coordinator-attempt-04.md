# AWOP-17-01 担当変更の契約と利用側の結合

- Worker: coordinator
- Attempt: 手動記録 04
- Outcome: completed
- Execution Repository: control-plane, web
- Updated At: 2026-12-15T02:00:43Z

## 実行結果

[Protocol #29](https://github.com/awop-work/awop-protocol/pull/29) のマージ版 `1a96ddc2e90007240b365169da00ab79cc82237d` にControl Plane `29cb12ac49` とWeb `59481c6e67` の固定依存を更新した。両方の元の固定版は `7642fd65b` だった。

## 変更Path

- Control Plane の `Cargo.lock`、`crates/awop-control-plane/Cargo.toml`、`contracts/operations.json` と `tests/http_contract.rs`（後者2件は同じクレート内）、`vendor/repository-map/awop-repository-map/` と `vendor/workflow/awop-workflow/` のマニフェスト、ロック、検査値。
- Web の `package.json`、`package-lock.json`。

## 検証

- Control Plane #201の統合版を基準に、#200の古い固定依存と操作一覧との差を照合した。105操作に改善提案の12操作を未実装として加え、契約試験4件で既存の処理と未実装応答を確認した。
- 取り込み版をローカルでパッケージ化し、Webの隔離コピーでソースの版、ダイジェスト、公開入口、型検査と36件の試験を確認した。
- 専用PostgreSQLとHTTPの試験で受領・担当変更の応答消失と遅延書き込みを確認した。同じDBから得た応答をWebに渡し、通常照会、再ログイン、旧セッション失効、本人の不一致を含む描画試験16件が成功した。

## Findings

応答が届かなくても照会結果で担当状態を判断できる。再ログイン時は旧認証の失効と遅延書き込みの拒否を確認してから、現在の担当者を表示する。別PRのControl Plane #200は変更していない。

## Follow-up

実ブラウザと稼働中のサーバーで同一タブの再ログインから手動操作まで確認する作業は、[実機検証](../../../../17-phase-2/tickets/AWOP-17-01-C6.md)で追う。
