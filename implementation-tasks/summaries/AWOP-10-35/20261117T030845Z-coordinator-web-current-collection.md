# 現行Webテストの収集と実行

- Worker: coordinator
- Outcome: partial
- Execution Repository: web、protocol
- Updated At: 2026-11-17T03:08:45Z

## 実施結果

- 現行Webと現行Protocolの隔離コピーで、NodeNext用とBundler／JSX用の2つの既存compiler設定を順に実行した。
- ルートの生成テスト15ファイルは140 pass、nestedの生成テスト53ファイルは700 pass。両方ともfail／skip／cancel／todo 0。以前の記録はnested 52ファイルであり、今回の53ファイルには追加されたRunner設定のinteractionテストを含む。
- Webのsrc、tests、public、.githubおよび使用した設定の結合SHA-256は `c292e78b20dfa7eb7eb2e7d76cdcc34c4397612c5ad7998c66cd330608e730b6`、Protocolの結合SHA-256は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。実行前後で現行と隔離コピーが一致した。
- Nodeのテストハーネスを使用した結果であり、実ブラウザ検証やHosted CIの実行結果とは区別する。依存の追加取得や外部サービスへの接続は行っていない。

## 残る作業

- C3の独立レビューと正式受入、別途必要な全体検証を確認する。
