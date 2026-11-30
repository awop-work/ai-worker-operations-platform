# テスト監査の追加照合

- 対象: Protocol batch 009、Spec batch 005、Control Plane batch 010・017。
- Protocolの承認済み計画提案3宣言は正常・旧形式、stale識別子、外部Evidence・依存関係の不正を別々に検査する。残る全ケースの代替比較は未完了。
- SpecのHTTPS設定テストは6宣言であり、元報告の7件は誤り。起動テストは設定側の実証明書検証や復元の観測を全面的に代替しない。
- Control Plane 010は基準版の対象6ファイルを確認した。scope conflictの単体テストはtransaction未開始、実DBテストはversion不在を観測し、完全な同値性は未確定。
- Control Plane 017のSUCCESSケースはDONEとMap未同期を確認する。最終AC-02はBaseline更新を求める一方、Phase 1確定事項はMap同期を後続へ送っている。最終AC-02達成の証明とは扱わない。
- いずれも静的照合であり、テスト実行・CI成功・削除可否は確認していない。各対象の追加照合と全体集計は未完了。
