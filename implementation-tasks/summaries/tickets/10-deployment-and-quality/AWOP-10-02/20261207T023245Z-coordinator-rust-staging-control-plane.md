# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: StagingのRust Control Plane配布
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-07T02:32:45Z

## 実行結果

Control Plane PR #178を `80a6048fc1ccf1edb55add3bd7b92533adbfce84` として取り込み、Staging VPSへRust版を配布した。配布IDは `control-plane-80a6048fc1cc-0b26064228f5850b`。事前検査と実配布には中央PR #265〜#268を含む版を使用した。

## 変更Path

- `deployment/staging/preflight.sh`
- `deployment/production/preflight.sh`

## 検証

- PR #178のRust契約検証、必須CI、旧TypeScriptの重要DB試験が成功した。
- macOSの事前検査が `chmod` のオプション順で転送前に停止した。両環境の引数順を移植可能な形式に修正し、既存6試験、Bash構文、CIを確認してPR #268をマージした。配布に使用したtreeはマージ版と一致する。
- Staging事前検査に成功。Linux amd64向けのRust配布物を2回生成し同じハッシュであることを確認。転送対象は配布物、manifest、systemd unit、checksumで、Node.jsの起動資材を含まない。
- 配布時に実行中Execution、有効Lease、未解決の外部操作・安全操作、会話、委譲中の解析がいずれも0件であることを確認した。配布後に新Rustプロセス、Control PlaneとWebの稼働、ループバックHealth、受付再開を別の読み取り検査で確認した。

## Findings

- `80a6048` の追加マイグレーションを適用できた。旧切替先とWebは維持した。新規配布はStagingのみに実施した。
- 旧TypeScriptの撤去と重複CIの整理は、G1の受入結果と代わりの検証を確認してから行う。

## Follow-up

- G1の既存依頼に対する実機受領と結果はAWOP-09-21-C14の実行Summaryに記録した。一般Taskの検証と関係する旧CIの整理は継続。
