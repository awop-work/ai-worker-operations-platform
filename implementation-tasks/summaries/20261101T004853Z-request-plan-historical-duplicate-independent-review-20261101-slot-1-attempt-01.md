# request-plan-historical-duplicate-independent-review-20261101 実行Summary

- Task: request-plan-historical-duplicate-independent-review-20261101
- Worker: slot-1
- Attempt: 129b884f-42aa-4186-b13e-a36dacff4506
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T00:48:53.306Z

## 実行結果

指定された修正前スナップショットと対象4ファイルを静的に比較し、再送時の対応付けに関する2件の不具合と、指定された条件分岐の可読性要件に関する1件を確認しました。ファイルは変更していません。

## 変更Path

- なし

## 検証

- shasum -a 256 <対象4ファイル>: 4ファイルとも契約に記載されたハッシュと一致しました。
- git diff --no-index <修正前スナップショットの対象ファイル> <現在の対象ファイル>: ソース2ファイルとテスト2ファイルの差分を確認しました。テストは実行していません。
- diff -qr <snapshot/control/src/control-server/{request,persistence}> <current/src/control-server/{request,persistence}>: 両ディレクトリ内で異なるソースは指定の2ファイルのみでした。差分にクラスや再エクスポート専用ファイルの追加はありません。

## Findings

- 報告（未検証）: [P2] 生成IDとの偶然の一致が依存関係より優先され、同一グラフの再送を拒否します。src/control-server/request/request-plan-control.ts:889 と src/control-server/persistence/task-plan-repository-storage.ts:864 は、明示IDを省略したタスクの生成IDが旧タスクIDと一致すると、依存関係を調べる前にその対応を固定します。旧タスク2件が同じ基本属性を持ち、依存関係だけが異なり、生成IDが本来もう一方に対応すべき旧IDと衝突した場合、後続の依存照合で conflict になります。生成IDの一致を無条件に固定せず、明示IDを尊重した上で依存関係を含む一対一の対応を確認し、ローカル・永続化両経路にこの衝突の回帰ケースを追加してください。
- 報告（未検証）: [P2] 同じ基本属性と依存関係を持ち、Planned Impactで識別できる旧タスクを再送できません。src/control-server/persistence/task-plan-repository-storage.ts:850 の候補選択は title、goal、kind、scope と依存関係のみを使い、複数候補なら同:882で拒否します。一方、src/control-server/persistence/task-plan-workflow-admission.ts:151 は対応付けたIDと提案順の Planned Impact を結び、src/control-server/persistence/task-plan-workflow-impact.ts:77 で保存済みImpactとの一致を確認します。そのため、旧IDを省略した2件の基本属性・依存関係が同じでもImpactが異なれば、正しい対応を検証できる情報があるにもかかわらず admission 前に conflict となります。安全に一意性を立証できる情報を候補の照合に含め、実際の admission を通る永続化回帰ケースで、Impactの入れ替えと変更も検証してください。
- 報告（未検証）: [P2] 独立した複数フィールドを混ぜた条件が残り、新たにも導入されています。src/control-server/persistence/task-plan-repository-storage.ts:877 は taskId と dependsOnTaskId の判定を一つに結合し、同:878 は dependencyKind と依存先IDの判定を結合しています。また既存の同:1037 には title、overview、kind、scope、作成者、担当者、作成日時を混ぜた長いガードが残ります。これは今回の明示的な受入条件に反します。判断ごとにガードを分け、評価順と conflict の振る舞いを維持してください。

## Follow-up

- 追加されたローカル・DB統合テストは、依存関係が異なる旧ID省略タスクの再送と依存変更拒否を確認しますが、生成IDと旧IDの衝突や、同じ依存関係でPlanned Impactだけが異なる候補を扱っていません。統合テストの追加ケースはworkflowSourceを伴うproduction admission経路も通していません。
- 認可・ロック・トランザクション境界自体は対象ソース差分で変更されていません。実DB、競合時の動作、およびテストの合否は本レビューでは未検証です。
- 対象2ディレクトリのソース追加はなく、今回の小さな追記だけを理由にファイル分割を求める根拠は確認できませんでした。変更により役割を失った旧経路も確認できませんでした。
