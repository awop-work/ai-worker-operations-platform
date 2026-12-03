# review-conflict-decision-read-dec03ai 実行Summary

- Task: review-conflict-decision-read-dec03ai
- Worker: slot-1
- Attempt: 17408990-1dde-49f0-afe1-8cbf6d484c54
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T08:53:09.850Z

## 実行結果

旧読取りが再計算するのは保存済み入力のハッシュとDecision IDであり、競合の判断結果自体ではない。Rustの通常入口ではダッシュボード表示に必要な保存列を直接読む。差が出る保存データの比較実測は確認できていない。

## 変更Path

- なし

## 検証

- ローカルGitで26d9455と81a55d6の対象ソースを読み、移行資料の実行記録と照合: 読取りのみ実施。新たなテスト実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 観察: 旧26d9455のsrc/control-server/persistence/conflict-decision-repository.ts:262-309、410-427、444-475では、readおよびlistが保存行を検証する。src/control-server/conflict/conflict-decision.ts:361-395とconflict-input.ts:861-878では、保存Snapshotの入力を検証・正規化してSHA-256ハッシュと決定的Decision IDを再計算し、保存された参照と照合する。TaskやNodeの参照結合も検証するが、resultを競合分析から再判定しない。
- 報告（未検証）: 観察: 旧生成時のcreateConflictDecisionはconflict-decision.ts:398-412で入力から同じIDとハッシュを生成し、不足する参照を補って整合性を検証する。生成時にもresultそのものをこの関数で再計算していない。
- 報告（未検証）: 観察: 旧ダッシュボードはproject-dashboard-read-model-reader.ts:177、596からrepository.listを呼ぶ。Rust 81a55d6ではcrates/awop-control-plane/src/http.rs:163-168でルートを組み込み、browser_dashboard.rs:35、77-88、300-345のGET /api/projects/{projectId}/dashboardからconflict::readに到達する。browser_dashboard_conflict.rs:18-31、54-95は現在のProjectとRestore Generationの判断列を読み、Taskごとの最新判断を選んで表示値を検証するが、Snapshotやそのハッシュを取得・再計算しない。
- 報告（未検証）: 実行記録: specのdocs/migrations/rust/2026-11-30-parity/browser-verification.tsv:12には、所有者セッションのダッシュボードGETについて、旧fixtureの保存状態で両版とも200、JSON値一致と記録されている。この記録は当該fixtureに限る。
- 報告（未検証）: 未解決の条件: 現行GenerationのDecision行で、表示列は有効だが保存Snapshotの入力と保存ハッシュが一致しない場合、旧listは整合性違反として拒否する一方、Rustの当該読取りはSnapshotを参照しない。この保存状態での両版の実測結果は確認できていない。

## Follow-up

- なし
