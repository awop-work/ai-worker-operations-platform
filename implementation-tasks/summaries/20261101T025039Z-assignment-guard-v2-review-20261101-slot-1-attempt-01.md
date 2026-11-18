# assignment-guard-v2-review-20261101 実行Summary

- Task: assignment-guard-v2-review-20261101
- Worker: slot-1
- Attempt: f24be8e9-8e79-492b-ae9a-ca3ab5786a1f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:50:39.518Z

## 実行結果

v2の追加差分について、静的比較では評価順序、短絡、返却値の変更は見つからなかった。前回の二つの具体的な改善提案は反映されている。前回レビューが残した周辺経路の網羅調査とCI・実DBでの検証は完了していない。

## 変更Path

- なし

## 検証

- 指定manifestと両patchのSHA-256照合: すべて指定値と一致。manifest記載の6ファイルについて現行sourceのbeforeと候補のafterも一致し、候補ファイルの追加・削除行はv2 patchと一致した。
- 両patch、候補source、前回レビュー、関連要件・スキル・対象テストの静的照合: 実施。契約に従いテスト、型検査、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: 【観察】候補の src/control-server/task-assignment/cancel-terminal-transaction-evidence.ts:342 と :428 の二つのidentity条件は、元のOR式の各比較を同じ左から右の順に実行し、最初の不一致で同じdatabaseIdentityMismatchを返す。rowText／rowNumberの短絡と例外発生位置も維持される。前者はidentityの後にversion conflict、状態WAITING、evidence読取を評価し、後者は全identity一致後にbinding versionを返す。
- 報告（未検証）: 【観察】候補の src/control-server/task-assignment/queue/queue-scheduler.ts:677 では、競合結果を生成する局所関数を不一致時だけ呼び、lane、kind、projectId、units、payload identityの順序を維持する。凍結された返却値の各フィールドは以前と一致し、一致時のduplicate結果も変わらない。前回指摘の競合結果オブジェクトの五重複製は解消されている。
- 報告（未検証）: 【観察】前回提案の二つのevidence identity条件の分割も反映されている。今回の追加差分にはDB mutationやtransaction境界の移動は見当たらない。確認した置換箇所に、役割を失った旧経路は見当たらない。
- 報告（未検証）: 【残る検証】tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:161 にはduplicate、payloadおよびprojectの競合例がある。tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts:205 にはWAITING、identity conflict、duplicate retryの例があるが、今回実行していない。複数条件の同時不一致時の優先順位と、実DBでのrollback・競合・認可失効・stale/retryの十分な保証は確認できていない。
- 報告（未検証）: 【未確認】前回レビューの周辺条件の網羅調査およびintegration testのCI実行・skip条件は未完了。CI設定は指定read scope外のため確認していない。実DB検証の成功を主張できない。

## Follow-up

- 既存の対象unit・integration testとCI実行条件を確認し、必要な専用test DBで実行する。identityとversionなどの同時不一致を既存ケースが観測しない場合は、重要な優先順位と副作用を確認する最小限のケースを検討する。
- 前回から持ち越した周辺条件の網羅調査を、必要な範囲を指定した別レビューで完了する。
