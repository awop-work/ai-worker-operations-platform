# C15単体テストの現行ソース再検証

- Worker: coordinator
- Outcome: completed validation; task acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T04:07:00Z

## 結果

- 現行WAITING単体23件とR4単体3件を、Node.js 24.22.3でまとめて実行した。26 pass、fail／skip／cancel／todo 0。
- 実行は隔離コピーで行い、環境変数を必要最小限に限定した。DBや外部サービスには接続していない。これはCoordinatorによる実行である。
- 実行前後とも、Control Planeのsrc、prisma、tests、scripts、.githubのパスと内容を連結したSHA-256は、現行ソースと隔離コピーの両方で `62f13d0cb2ce3b8236afe86013b247ac42eb19899e1627e776c4506edc6d637e`。Protocolのcommon、browser-api、runner-apiも両方で `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で一致した。
- WAITING単体ファイルのSHA-256は `be62498a8182e8899c52a1fe86da00ec1e34e4939cd31e7f7a1906d574563600`、R4単体ファイルは `cc5ca95593cd8e8f175cc1fda01e186ea2ad3a5320da645d0ad16950de1911a6`。両方が実行前後の現行ソースと隔離コピーで一致する。

## 留保

- これは新しい26件の実行であり、過去の26件実行で記録されていなかったR4の事前ハッシュを遡って証明するものではない。実DB検証と正式受入は別に扱う。
