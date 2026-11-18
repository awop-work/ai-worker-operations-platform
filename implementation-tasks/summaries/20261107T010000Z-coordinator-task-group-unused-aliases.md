# Task Groupの未使用別名を削除

- Worker: Coordinator
- Outcome: 直接反映、局所検証済み
- Execution Repository: control-plane
- Updated At: 2026-11-07T01:00:00Z

利用者の不要な別名を削除する指示に基づき、Task Groupの生成・表示・永続化に残っていた互換用定数の別名31件を削除した。正規の定数と失敗分類は維持した。

## 変更Path

- `src/control-server/task-assignment/task-group-production-factory.ts`
- `src/control-server/task-assignment/task-group-dashboard-display-producer.ts`
- `src/control-server/persistence/task-group-dashboard-display.ts`

## 検証

- 登録済みRepositoryのソース・テスト・要件を横断して参照を確認した。1件はテスト内の別モジュールとの名前衝突を避けるため、正規定数に付けたローカル別名であり、削除したexportの参照ではない。
- Control Planeはprivate packageであり、対象は公開ProtocolではなくControl Server内部の別名だった。
- 対象3ファイルをまとめた候補で製品・テスト型検査、Lint、既存のTask Group関連テスト22件が成功し、skipはなかった。
- 反映後の対象ファイルは検証済み候補と一致し、`git diff --check`も成功した。

## Follow-up

- 残る別名候補は公開境界と参照を個別に確認する。今回の局所検証を全体の正式受入や最終横断検証とは扱わない。
