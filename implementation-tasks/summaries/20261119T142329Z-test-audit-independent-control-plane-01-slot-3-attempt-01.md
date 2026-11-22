# test-audit-independent-control-plane-01 実行Summary

- Task: test-audit-independent-control-plane-01
- Worker: slot-3
- Attempt: c363d5a7-b082-4a4a-a3d6-b86e8c2709e9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:23:29.405Z

## 実行結果

静的監査では対象ファイルのテスト宣言は1件で、主分類はD。CI未実行とテストの検出価値は別の判断である。指定ベースラインのHEADは確認したが、現在のファイル内容とコミットのバイト単位の一致は利用可能な読み取り手段では検証できなかったため、結果はpartial。

## 変更Path

- なし

## 検証

- 読み取り専用のファイル閲覧・静的検索: 対象宣言、CI workflow、DB gate、unit比較候補、Version Guard実装および正式Ticketを確認。テスト実行・外部接続なし。

## Findings

- 報告（未検証）: D — tests/integration/awop-01-04-version-guard.test.ts:260「stale and future versions reject without changing version or updated_at」: 期待Version 0で一度更新し、その後stale 0、future 2、存在しないIDを渡して全てVERSION_CONFLICTとなること、および既存Projectのversion、name、updated_atが変わらないことを検証する（同ファイル:264-314）。専用PostgreSQLとテスト内SQL adapterを用いる。
- 報告（未検証）: Dの根拠: 同ファイル:14,260-263はRUN_DATABASE_INTEGRATION=1以外でskip。通常CIは.github/workflows/ci.yml:33-39で0を明示し、package.json:52のcheckはregular runnerを呼ぶ。PRの明示的DB gate（.github/workflows/ci.yml:68-105）と手動workflow_dispatchのfoundation/workflow/product gateには対象ファイルが指定されていない（.github/workflows/ci.yml:158-199、.github/actions/run-foundation-database-gates/action.yml:7-60、対応するworkflow/product actionのtest-filesを静的検索）。DB gateは指定ファイルだけを実行する（.github/actions/run-database-gate/action.yml:31-35,54-63,79-97）。これはCI設定についての判断であり、専用ローカル実行が不可能という意味ではない。
- 報告（未検証）: 価値との重複: stale/future拒否と無変更は正式要件の対象（spec: implementation-tasks/01-system-boundary/tickets/AWOP-01-15-version-guard.md:11-20,36-47）。ただし本テストのSQL executorはテスト専用（tests/integration/awop-01-04-version-guard.test.ts:133-205）で、production adapterや同時更新の検証ではない。よってDを無価値や削除推奨とは扱わず、Aとしての一意性も未確定。
- 報告（未検証）: 比較候補: tests/unit/version-guard.test.ts:132-162は同じstale/future/missing conflictと状態不変をインメモリexecutorで検証するが、実DB境界が異なる。さらに通常ビルドのtsconfig列挙には当該unitファイルの明示登録が見当たらず、CIで実行される安定した代替と断定できない。そのためB/Eには分類しない。
- 報告（未検証）: 件数: A=0、B=0、C=0、D=1、E=0、F=0、U=0。これは主分類のみの集計であり、実行状態と検出価値の重複を排除するものではない。
- 報告（未検証）: 基準: .git/refs/heads/developは926772ffe2e8b13644de942190671860012db6c7を示し、提供された開始時git statusはclean。ただし開始時点以降の変更やcommit内blobとの比較は検証できず、現内容の完全一致／差異は未確認。

## Follow-up

- 固定コミットと現在の対象ファイル、CI設定および参照ファイルの差分を読み取り専用のgit diffで検証できる手段を提供する。
- CI上の実DB検証を復活させるかは、テスト専用adapterの保証とproduction adapterの必要な保証を区別して判断する。
