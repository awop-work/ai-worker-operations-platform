# AWOP-17-10-C2 自動修正の上限と再開のCI試験

- Worker: `coordinator`
- Attempt: 手動記録／01
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-18T06:58:54Z

## 実行結果

[Control Plane #206](https://github.com/awop-work/awop-control-plane/pull/206) の `e21348c24028` で、自動修正の試験用に移行済みの一時DBを複製し、接続設定を用意した。受領用のDBとは別に作成し、既存のテスト工程の終了時にまとめて破棄する。

## 変更Path

- `.github/workflows/ci.yml` のDB試験工程に、専用DBと接続設定の準備、該当試験の合格確認を追加した。DBの移行、製品の処理、配布設定、権限に変更はない。

## 検証

- 専用PostgreSQL 16でCIと同じDB作成と合格確認の処理を実行した。サーバーが参照するWorkflowの `cargo test --locked --offline --test receipt_database -- --ignored --test-threads=1` で5件すべてが通った。自動修正の試験が実際に実行されたことも照合した。
- CI定義をYAMLとして読み込み、DB試験部分の `bash -n` と `git diff --check` が通った。

## Findings

[前のCI](https://github.com/awop-work/awop-control-plane/actions/runs/50239972817) は、Workflowの `tests/support/correction.rs` が必要とする専用DBの接続設定を用意していなかった。受領の試験を個別に実行しただけでは見つからなかった。

## Follow-up

[修正後のCI](https://github.com/awop-work/awop-control-plane/actions/runs/50242640545) でDB試験と最終判定が成功した。追加の対応はない。
