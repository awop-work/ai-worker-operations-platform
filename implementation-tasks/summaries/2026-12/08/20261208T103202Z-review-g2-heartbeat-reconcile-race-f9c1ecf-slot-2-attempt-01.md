# review-g2-heartbeat-reconcile-race-f9c1ecf 実行Summary

- Task: review-g2-heartbeat-reconcile-race-f9c1ecf
- Worker: slot-2
- Attempt: fda3d859-a5f8-4531-a3aa-2d44beeb02cb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:32:02.723Z

## 実行結果

旧テストと現行ルートの SQL・再試行を追跡した。現行実装では旧テストと同じ停止位置で RECONCILE を先にコミットさせることはできない。一方、通常 heartbeat が RECONCILE のコミット後に実際の競合を受けて再試行する決定的な順序は、読み取りだけでは確定できなかった。

## 変更Path

- なし

## 検証

- 旧 commit 26d9455 のテストおよび指定された固定ツリーと候補ツリーの関連ソースを読み取り: 完了。指示に従い、テスト実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測事実: 旧 tests/integration/runner-availability.test.ts:575-607 は、認証済み heartbeat トランザクションを runnerSession.updateMany の直前で停止し、RECONCILE を完了させてから再開する。Prisma P2034 と heartbeat の ACCEPTED、保存された heartbeat 時刻を検証している。
- 報告（未検証）: 観測事実: 固定ツリーの crates/awop-control-plane/src/runner_task_liveness.rs:105-135,157-185,291-330 では、通常 heartbeat は /api/runner/v1/messages から SERIALIZABLE transaction を開始し、認証後に session を FOR UPDATE して時刻と version を更新する。40001 と 40P01 は crates/awop-control-plane/src/runner_revocation.rs:10-25 の判定を通じて最大3回再試行し、成功は HTTP 204、使い切れば 503 になる。
- 報告（未検証）: 観測事実: heartbeat の認証は crates/awop-control-plane/src/runner_session.rs:279-292 で runner、session、generation を FOR SHARE する。RECONCILE は crates/awop-control-plane/src/runner_availability_device.rs:164-210,265-303 で先に runner を FOR UPDATE、次に session と generation を FOR SHARE し、必要なら runner を更新する。したがって heartbeat が認証を終えた後に旧テストと同様に停止すると、RECONCILE は heartbeat の runner ロックを待つため先にコミットできない。逆方向に単に並行実行して成功した結果だけでは heartbeat の再試行は証明できない。
- 報告（未検証）: 観測事実: RECONCILE 自身も SERIALIZABLE で 40001／40P01 を最大3回再試行する。ロック待ちやデッドロックが heartbeat 側の失敗を意味するとは限らず、両ルートの競合方向を区別する証拠が必要である。
- 報告（未検証）: 提案: 候補ツリーの crates/awop-control-plane/tests/runner_session_http.rs:594-674 の RemovalFixture は、専用 DB の確認、認証済み Runner、接続済み session、Project・Repository・Binding と router の再利用元になる。同ファイル:1726-1739 の通常 heartbeat payload と digest、および固定ツリーの crates/awop-control-plane/tests/browser_auth_http.rs:5740-5762 の RECONCILE 入力を組み合わせられる。Runner を setup 済み・ENABLED・PAUSED、session を有効な heartbeat 時刻に整えれば、RECONCILE の変更対象を明確にできる。
- 報告（未検証）: 未解決: 第三の DB transaction による runner 行のロックと待機観測で順序を制御する案はあるが、結合された認証 SELECT の行ロック取得順と RECONCILE の session ロック待ちによって、期待した順序や heartbeat 側の 40001 が必ず起きると静的証拠からは断定できない。テストには実際の heartbeat attempt の SQLSTATE と再試行を識別する観測手段が必要であり、単に HTTP 204 と保存値を確認するだけでは旧要件を満たさない。仮想的なエラー注入は実競合の証拠にしない。
- 報告（未検証）: CI 提案: 決定的な同期・観測方法を確定できた場合、migration 済みの専用 disposable PostgreSQL と独立した複数接続を割り当て、対象テストを明示的に実行する。既存の単独 heartbeat 成功や複数 heartbeat の成功ケースはこの競合テストに重複させない。CI の具体的なジョブ割り当ては宣言された読み取り範囲に CI 設定が含まれないため未確認。

## Follow-up

- 実 DB での検証を許可された担当者が、両ルートの待機順序と heartbeat 側の SQLSTATE・再試行回数を観測できる同期方法を確定する。
