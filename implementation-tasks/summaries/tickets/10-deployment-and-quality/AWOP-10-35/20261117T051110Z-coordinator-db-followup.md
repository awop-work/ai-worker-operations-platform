# 受領・Human GateのDB検証と入力照合

- Worker: coordinator
- Outcome: targeted validation completed; acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T05:11:10Z

## 実施結果

- 子Task受領とHuman Gate Browser APIの現行統合テスト2ファイルを、Node.js 24.22.3と新規の移行済みPostgreSQL 16で直列実行した。17 pass、fail／skip／cancel／todo 0、共有TAP guard成功。検証用Containerは所有ラベルを確認して終了した。既存DBは使用していない。
- 実行前後の現行Control Planeと隔離コピーについて、CI起動Actionとその新規単体テストの2パスを除くsrc、prisma、tests、scripts、.githubの結合SHA-256はともに `c661576e80b4e01ac66dfb9756dec467da89c94f4452be0084c7054e4bc1fced`。Protocolのcommon、browser-api、runner-apiも `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で一致した。除外した2パスは今回のDBテスト実行には使っていない。
- 子Task受領テストのSHA-256は `6cf0471b03d93f9c91a12604b26695d2a16ab78351ccd5e78fa60aa841f03fa0`、Human Gate Browser APIテストは `2c24f4645bd0fe343b0232e51bc1f9ffe6c5b757f28f4856f6734fb8711d2597`。
- 別途成功したCritical DB 21ファイル・107件の実行コピーと現行を個別照合し、admission `cb396cc2fc955cdbb7c36012cdb820b1b39671252f15fa32d155567e69664135`、restore `af91d845b9496be23308580d373604209def7522ca6ecbb930acafa1cf4cec70`、Human Gate C2 `060a0d2f696be784718dc57477d4772514224d8f2ea7408d1f7cc1f5f2812ba8`、Cancel C2 `a1efeefd092e29514dd102a9e4d3e71558db7f9df015de79f0411fdcda186743` の各入力が一致した。これら4ファイルは実行リストに含まれ、同実行のmandatory skipは0だった。

## 留保

- これは22ファイル全体のCritical成功ではない。Demo fixtureは未実行であり、Hosted CIとscheduled gateの実行結果も含まない。正式受入は各Taskの要件・独立レビューと分けて確認する。
