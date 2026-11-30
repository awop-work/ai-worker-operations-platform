# request-plan-replay-collision-review-20261101 実行Summary

- Task: request-plan-replay-collision-review-20261101
- Worker: slot-1
- Attempt: a8ad0e4a-f9e5-43b9-b7f1-157de908d8cb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-31T16:46:32.387Z

## 実行結果

修正前スナップショットと指定された現行ファイルを読み取り専用で比較し、リプレイ判定とエラー優先順に2件の指摘を確認しました。指定範囲外の呼び出し元やトランザクション実装を追跡できないため、認可・原子性・本番経路の全体確認は未完了です。テストは指示どおり実行していません。

## 変更Path

- なし

## 検証

- 指定ファイルの修正前スナップショットとの差分確認、および SHA-256 確認: 現行 service、storage、intake test のハッシュは指定値と一致。テスト、DB、外部接続は実行していない。

## Findings

- 報告（未検証）: [P2] 同一グラフでも、過去に明示IDで保存された同属性Taskを複数個ID省略で再送すると競合になる。src/control-server/persistence/task-plan-repository-storage.ts:868-872 と src/control-server/request/request-plan-control.ts:894-897 は、依存関係を比較する前に残存候補がちょうど1件であることを要求する。例えば、同じタイトル・種別・goal・scopeを持つ過去の2 Taskがあり、一方だけが明示IDの第3 Taskに依存する場合、両TaskのIDを省略して同じ依存関係を再送すると、依存関係で一意に対応付けられるにもかかわらず候補2件で拒否される。永続経路とローカル経路の両方に同じ問題がある。既存の「duplicate omitted IDs」テストは初回から省略されたIDが再送時も同じ派生IDになるケースであり、この履歴IDからの移行を検出しない。依存関係を含む一対一対応を安全に決定できるケースを扱い、ローカルと再起動後の永続経路に回帰ケースを追加することを推奨する。
- 報告（未検証）: [P2] ローカルキャッシュ経路で既知の不一致より先にDB照会が実行され、エラーの優先順が変わる。src/control-server/request/request-plan-control.ts:1909-1919 は planMatchesProposal より先に matchesDependencyGraph を await する。キャッシュ済みPlanに対しタイトルなどが異なる提案を受けたとき、修正前は直ちに REQUEST_PLAN_CONTROL_CONFLICT だったが、DB照会が失敗するとストレージエラーが先に返る。判定済みの不一致を先に拒否し、その後にグラフを照会する順序と、照会失敗時の回帰ケースを推奨する。
- 報告（未検証）: 観察: src/control-server/request/request-plan-control.ts:819 と src/control-server/persistence/task-plan-repository-storage.ts:829-831 は正規化後のID重複を拒否し、ユニット・統合テストに衝突ケースがある。永続照合はProject、Plan、Request、Contractを条件に含め、対応元・対応先の件数も確認している。
- 報告（未検証）: 観察: tests/integration/request-intake-conversation.test.ts の競合ケースはProject行を保持し、両処理が待機したことを確認してから解放し、勝者・receipt・行数を検査する。ただしテストは実行しておらず、指定範囲外の本番呼び出し元を含むロック順や受付全体の安全性は確認できない。
- 報告（未検証）: 保守性: 同じグラフ対応規則が service と storage に別実装され、どちらも多数の逐次ガードを持つ。今回の不具合修正時には両者の判断が再びずれない最小の整理を検討する余地がある。新しいクラスは確認範囲の差分に導入されていない。

## Follow-up

- 同属性の履歴Taskを複数ID省略で再送するケースについて、ローカル・永続・再起動後の振る舞いを修正し、実DBを含む対象テストで確認する。
- 認可失効、受付・admissionのトランザクション結合、ロック順とエラー伝播を完全に確認するには、指定範囲外の呼び出し元と本番構成の読み取り範囲が必要。
