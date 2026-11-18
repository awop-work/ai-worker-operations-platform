# Finalizer・認可・Leaseの中継整理

- FinalizerのProtocol検証、Human Gate、Projectアクセス、Integration確認、Conflict、Lease解放で不要な中継と別名を削除した。テストも実際の実装を直接参照する。Protocol未対応時の安全停止と、認可・トランザクションの境界は維持した。
- 検証: 対象を含むTypeScript型検査、対象のESLint、関連テスト106件、`git diff --check`が成功し、適用した15ファイルが検証内容と一致した。ESLintは既存の未使用importを2件警告した。
- 実DBを伴う認可・Lease競合の検証は最終確認で行う。
