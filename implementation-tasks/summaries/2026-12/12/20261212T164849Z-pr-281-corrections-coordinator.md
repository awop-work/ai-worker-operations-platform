# PR #281 レビュー指摘の修正

- Worker `coordinator`
- Attempt 手動記録（20261212T164849Z）
- Outcome `completed`
- Execution Repository `spec`、関連する検査処理は `awop-ops`
- Updated At 2026-12-12T16:48:49Z

## 実行結果

[前回の照合](./20261212T163241Z-pr-281-review-comments-coordinator.md)で確認した7件を修正した。[資料のPR #281](https://github.com/awop-work/ai-worker-operations-platform/pull/281) に `58fb3e0c` を追加し、検査処理と回帰テストを [awop-ops PR #4](https://github.com/awop-work/awop-ops/pull/4)（`31b68a4b`）に分けた。マージ、コメントへの返信、スレッドの解決操作は行っていない。

## 変更Path

- `spec` の `requirements/` 配下の02、03、07、10、12で、承認待ちの状態、自己割当の待ち順、問い合わせの開示範囲と失効、Runnerの環境別の保存条件を揃えた。
- `README.md` の環境構築への導線を復旧した。`basic-design/09-request-example.md` と同じディレクトリの `awop-basic-design-release-2.html`、`awop-basic-design-release-2.pdf` で、依頼者のRunnerから調査先を読める前提を明示した。
- `implementation-tasks/13-decisions/TRACEABILITY.md` を版ごとに分けた。`awop-ops` の `tools/awop-ops/src/traceability/registry.rs` と `tools/awop-ops/src/traceability/registry/tests.rs` で参照先を検査し、P0判定を第1リリースに固定した。

## 検証

- 第1リリース46件、第2リリース63件のIDと参照先が各版の見出しと一致した。P0の従来の実装・テスト行、旧版の本文は維持した。
- Markdown 8ファイルの内部リンク190件、HTMLの目次・検索・図の拡大、PDF全32ページの本文差分と内部リンク86件を確認した。本文の変更は27ページだけで、描画も確認した。
- `npm run test:deployment` は新規5件を含む38件が成功。`npm run check:deployment`、変更したファイルの `rustfmt --check`、双方の `git diff --check` も成功。PR #281にCIの表示はなく、PR #4のCIは[成功](https://github.com/awop-work/awop-ops/actions/runs/48999718349/job/150713277557)。
- PR作成後の `git status --short --untracked-files=all` で専用作業ツリーは両方とも差分なし。本記録を追加する前に、元の作業ツリーの変更一覧が開始時と一致することを確認した。

## Findings

`check:traceability` の指摘は84件から81件に減った。残った81件と `check:decision-mapping` の23件、`check:open-decisions` の4件は、資料の比較元 `df8489c1` と同じ内容だった。全体の `cargo fmt --check` と警告をエラーにするClippyは変更対象外の `release.rs` で失敗した。

## Follow-up

版別の検査には両PRの組み合わせを使う。比較元からある文書検査の指摘と `release.rs` の修正は今回の範囲外。
