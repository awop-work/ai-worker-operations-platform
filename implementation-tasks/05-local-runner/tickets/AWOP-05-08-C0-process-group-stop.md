# AWOP-05-08-C0: Process Group起動・停止境界

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 依存：AWOP-05-01、AWOP-05-07

## 目的

AWOP-05-01で採用した方式をRunnerへ組み込み、AI CLIとRepository由来Commandを同じ制約対象となるprocess groupとして起動・停止できるようにする。

## 対象

- [ ] AI CLIをprocess groupとして起動する
- [ ] Repository由来Commandをprocess groupとして起動する
- [ ] 子processと孫processを同じ停止単位へ含める
- [ ] TimeoutまたはCancel時にprocess group全体へ停止を指示する
- [ ] daemon化等で停止境界を抜ける試行を検出・拒否する
- [ ] AWOP-05-01で不成立となった方式を利用しない

## 対象外

- Path／環境変数／Credential分離
- egress allowlist
- CPU／Memory／実行時間上限と起動前probe
- Git Finalizer、Provider Credential保存

## 受け入れ条件

- [ ] AI CLIとRepository Command、その子processへ同じprocess group境界を適用する
- [ ] TimeoutまたはCancel時にprocess group全体へ停止を指示できる
- [ ] 孫processやdaemon化で停止境界を容易に回避できない
- [ ] Spikeで不成立となった方式を警告付きFallbackとして残さない

## 検証

- [ ] Unit Test：process group起動Policy
- [ ] 実macOS Integration Test：子／孫process、停止、daemon化

## 実装メモ

AWOP-05-01の採用方式をそのまま実装へ移し、新しいprocess isolation方式をこの子チケットで再選定しない。C1〜C3が追加制約を同じHostへ重ねる。
