# Runner remote 正規化の再比較

- 対象: 既存の remote parser と、結果型へ整理した parser。
- 検証: URL／SCP／bare、認証情報、区切り、percent encoding などを組み合わせた合成入力1,456件で、直前のコンパイル済み版と現在の source を比較した。診断用 TypeScript も型検査に成功。
- 結果: 正規化値または拒否結果の差は0件。以前検出した2つの fallback 差も解消した。
- 現在 source SHA-256: `004ac8501f496951efd0205a77425f98e8265b9a30c554ce04a13dab405ba90e`。比較元コンパイル済み source SHA-256: `1d0f21c8a800bef332d7c0646e5784a080c0fa6b1dd8f14c025947d4939a2206`。
- 制限: 合成入力の比較であり全入力の証明ではない。関連ユニットテスト13件と Runner の型検査は実装担当の報告で成功。
