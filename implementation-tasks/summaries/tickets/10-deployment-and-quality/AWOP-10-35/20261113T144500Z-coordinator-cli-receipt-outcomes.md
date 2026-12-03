# CLI／Web Task受領の拒否結果を整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。実DBの競合・認可検証は横断確認時に実施する。
- Execution Repository: control-plane

## 変更

CLI Taskの受領・再開で使われていた独自の拒否Errorを廃止し、SessionとEligibilityの拒否を明示的な結果にした。Web受領とCLI読取も同じ結果を扱う。Transaction内の拒否は通常のErrorで中断し、受領・再開の部分更新を確定させない。既存の拒否理由、順序、外部障害の分類と再開診断を維持した。

## 検証

- 関連型検査、ESLint、差分検査が成功し、反映先が検証したSourceと一致した。
- 対象Unitと変更前後の比較25件が成功した。Eligibilityの拒否組合せ1600通りで判定とDB読取順が一致した。
- 成功時のEligibility、CLI読取の拒否分類・Transaction、Web受領の拒否分類・書込み停止を変更前と比較した。受領と再開の拒否でcommitしないテストを追加した。
- 既存の外部Errorの分類では、理由取得時のgetterの読み取り順と診断を変更前と比較し、互換性を維持した。
