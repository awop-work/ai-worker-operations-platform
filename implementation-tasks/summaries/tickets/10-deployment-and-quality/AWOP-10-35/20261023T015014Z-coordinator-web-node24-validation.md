# Web Node.js24.22.1検証とコンパイル境界

## 成功した検証

現在Source SHA-256 e2e51b135b4db70343181e8f9cd5347a8f69306e5a39dea077a1784e115d8debを、生成物のない使い捨てコピーと既存依存で検証した。製品Source・設定・Testは変更していない。

| 工程 | 結果 | wall／user／system秒 |
| --- | --- | --- |
| npm run check | Lint・source型検査・root103件・Next webpack Build成功。0fail／skip／cancel | 52.86／90.32／6.80 |
| render Test compile | 既存Bundler／JSX構成が成功 | 5.07／8.25／0.41 |
| nested UI／API | 537pass、0fail／skip／cancel／todo | 8.78／30.06／3.25 |

出力は15 root＋52 nestedの正確なファイル集合に一致。RuntimeはNode.js24.22.1。固定Protocolの再Buildとの64実行ファイルとpackage定義の一致も確認。これらは局所Baselineであり、変更による短縮率やHosted CI成功、実Browser E2Eではない。並行の小さな局所調査を含むため厳密な性能比較には使わない。

## 統合案の判断

旧NodeNextとrenderのBundler／JSXは異なる診断責任を持つ。和集合probeでは20件の不要directiveだけでなく164件のUI Fixture型不整合が表面化し、generic helperのみでも解消しない。C3のコメント除去だけの単一compiler案は未確定としてBACKLOGへ戻した。型検査の抑止・any化・noCheckで成立させない。

読み取り専用Specialistの調査は静的な根拠を追加したが、環境上scratchを作れずpartialであったため、完全なReportとしては受け入れていない。実行EvidenceはCoordinatorの局所probeと上記検証に分けて保存した。npx wrapperだけの除去をフェーズ1-Fの達成と見なさない。
