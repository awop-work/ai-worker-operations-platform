# AWOP-17-16-C6 実行Summary

- Worker: coordinator
- Attempt: 手動記録／移行前の確定版と増分適用の結合確認
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-15T05:42:17Z

## 実行結果

R2-W02の7件のPRを再確認した。[Map #4の指摘](https://github.com/awop-work/awop-repository-map/pull/4#discussion_r4924663067)はAC-12の現行版保持に反するため修正した。[管理資料 #289の指摘](https://github.com/awop-work/ai-worker-operations-platform/pull/289#pullrequestreview-6344954166)に従い、既存2件の完了判定に旧版からの更新を含めて再検証した。他の5件に新たな修正指摘はなかった。

## 変更Path

- `implementation-tasks/17-phase-2/tickets/AWOP-17-16*.md` の親、増分適用・版別保存・後続の反映・移行前の版の保護。あわせて `implementation-tasks/EXECUTION_ORDER.md`、`implementation-tasks/PHASE_2.md`、`implementation-tasks/TRACEABILITY.md` と対応する検証記録を更新。
- [awop-repository-map `39188e4493`](https://github.com/awop-work/awop-repository-map/commit/39188e449337567eabac84a32a1dd95bd75b6ee5) の `src/map_incremental_code_graph.rs` と `src/map_incremental_snapshot.rs`。移行SQLや旧版の記録は変更していない。

## 検証

- PostgreSQL 16の専用DBに移行前のスキーマを用意し、Control Plane #202 `606f021e1f` の固定版Map `acac30e9cc` で初回の構成を確定した。履歴移行後、現行版の `code_graph_snapshot` がNULLで、関数・モジュールと出典付きの読み込み・呼び出しが残ることを確認した。
- `a.ts` だけを変更した。部分グラフの有無の両方で、修正前の `9db4f699cc` は無関係な記号2件を退役させ、読み込みと呼び出しの2件を退役させて出典を外した。試験内で保存結果を照合してロールバックした。
- 修正後は2通りとも `prepare` が保存前に競合を返した。ロールバックの前に、版、ノードID、状態、辺、出典、影響情報の一致を確認した。続いて同じ旧版から全体の再解析結果を確定し、部分更新に成功した。旧版の2関係と出典はそのまま残った。
- 別の専用DBで新形式の初回確定、改名、再更新、変更なしの4版を保存した。認証付き履歴APIで取得した応答をWeb #68 `f8c98d050e` で描画し、読み込み、呼び出し、当時のパスとコミットを照合した。[Rust試験34件と静的検査](./20261215T053320Z-slot-1-attempt-01.md)も成功した。

## Findings

現行版に有効な記号や退役前のコード関係があり、解析範囲を裏付けるグラフが未保存なら部分更新を見送る。ファイルだけの場合や退役済みの記録しかない場合は妨げない。全体の再解析結果の確定は保存処理から検証した。実環境の移行、管理者の画面操作、自動再解析は実施していない。

## Follow-up

履歴移行を先に適用し、マージ済みの修正版にサーバーの依存を固定する。[完了後の増分反映](../../../../17-phase-2/tickets/AWOP-17-16-C4.md)で、マップ更新を見送ってもTask完了が維持されることを確認する。
