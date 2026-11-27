# Rust Workflow の Impact Review

検証と評価の受領記録を照合して、現行の Planned Impact だけを含む Review 指示を発行する。同じ指示の再送では新しい指示を作らない。応答を受けると、発行時の Map、実行、証跡と照合し、Draft、Verified Impact、Verification Snapshot を同じトランザクションで保存する。検証済みコード、契約、Impact が変わった場合は旧証跡を失効させ、対象を Planned に戻してから新しい Review を発行する。

- 参照した既存境界は `task-workflow-production-continuation.ts`、`task-impact-workflow-prisma.ts`、`task-impact-workflow-repository.ts`。
- Impact Review の Draft がすべての既存ノードを含むこと、別 Project や Map 編集を拒否すること、変更がある場合だけ旧証跡を失効させることを単体テストで確認した。追加 SQL は隔離 PostgreSQL の既存スキーマで準備できた。
- 読み取り専用レビューで再検証が止まる経路を確認した。レビュー報告は旧 Snapshot の利用側が範囲外だったため差し戻し扱い。現行の Finalizer が最新 Snapshot を照合することは Coordinator が確認した。
- 旧 Runner／Rust Runner を使った一連の受領と、再検証・再起動・DONE までの通し確認は未実施。
