# G2 リポジトリ範囲と手動影響分析の互換試験

- Worker: coordinator
- Attempt: 改訂4と追加照合
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T08:45:41Z

## 検証

- 旧Protocol `11c5bc6` の `repository-scope-assessment.test.ts` と `repository-impact-analysis.test.ts` を固定版の依存ソースで実行し、25件が成功した。
- Workerは現行Rustの共有試験2件と合成JSON試験を実行した。他リポジトリや架空ノードを拒否し、承認待ちには読み取り専用の影響分析を受け付けた。全Mapの200,000ノードと64 MiBを受理し、上限超過を拒否した。 [Worker報告](20261205T084541Z-g2-protocol-legacy-contract-coverage-slot-1-attempt-04.md)
- Coordinatorは、未実行と報告された条件を現行Rust `990ebbd9`／`c5cde134` で追加実行した。各12,000ノードの二つのUnicode Mapを単独では受理し、組み合わせて64 MiBを超えた入力は拒否した。50,000ノードと100,000関係をContext3で保持し、末尾のノードを引用する影響分析を受理した。種別・リポジトリ数の上限超過、利用不可のMap、権限外リポジトリ、環境ファイルへの参照を拒否した。

## Findings

実行したJSON条件で旧版との不一致は見つからなかった。アクセサなどJavaScriptのオブジェクト固有の条件は、既存のTypeScript試験で維持する。Worker報告は一部未実行で差し戻し、追加で実行した条件をこの記録に残した。全体の旧試験台帳の照合と配布版は未確認。

## 変更Path

なし。
