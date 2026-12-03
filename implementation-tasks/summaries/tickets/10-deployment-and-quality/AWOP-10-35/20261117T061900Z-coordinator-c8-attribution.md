# Plan認可の検証入力と関連差分の照合

- Worker: coordinator
- Outcome: focused validation passed; acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T06:19:00Z

## 実施結果

- 現行Control PlaneとProtocolの隔離コピーで、既存のControl Planeテスト設定による型検査・emit・import書換えを実行した。その後、Plan更新とRouteの2単体テストを実行し、124 pass、fail／skip／cancel／todo 0、共有TAP guard成功。DBや外部サービスには接続していない。
- 実行前後、Control Planeのsrc、prisma、tests、scripts、.githubについて実Repositoryと隔離コピーのパス・内容を照合し、結合SHA-256 `2f6e220a03e3ae0b0ce6e9e331d470e53f29ba107f4a4bf7f48c85f80245a878` が一致した。Protocolのcommon、browser-api、runner-apiは `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で一致した。検証に使ったpackageとTypeScript設定も実行前後で一致した。
- 実行前後の個別SHA-256は、Plan本体 `e08f4c376e9ace13092b24d54de118d343e9f7bc917cfd6d9c2233fce047a83c`、Plan単体テスト `cb576d5b24944e728a5e65e2354bec39755dfe4593418cae8670a19095b7b2a5`、Route単体テスト `9fba9df28b1cc1b0e91fe99d5f198f85bf59f842bb3b5727df921f4ab4dd2014`。実行した各テスト生成物のSHA-256はそれぞれ `88d4e5506fa649fd0415cf23e1df1935580b13cf67a1760ef73830d8e573aaec`、`711c5ac1dc389445ef83828e56f153a965fecb03d55c0a7f1de34e679d3ac227`。
- 結合ハッシュは各対象ディレクトリを記載順にたどり、各階層の項目を名前順に並べ、ファイルごとに相対パス、NUL、内容をSHA-256へ順に追加した。リンクは入力として許可しない。ビルドとテストは既存依存物を使い、新規取得はしていない。
- 検証スクリプト自体はTypeScript型検査を通過した。最初の実行はNodeの既定表示形式をTAP guardが認識できなかったため成功扱いにせず、TAP出力を明示して上記の結果を得た。

## 既存差分と留保

- C8の当時の比較記録は、抽出前のNode／CI関連5ファイルと抽出後の対応を保存している。記録された比較結果のSHA-256は `0242e0fa883f20a0a7854c7e1febbe3fdba9ae3fe3a731e4aadb0c2be547fb79`。これは当時の比較であり、その後のNode・CI更新を含む現行ファイルが当時と同一だという意味ではない。
- C8の2026-10-23の実行報告後、C7は別の変更範囲で実装・受入された。現行C7のCancel入口には既存のassertion呼出しが残り、別途、現行Cancel C0・C1・C2のDBグループ11件も成功している。過去と現行の全差分が同一という主張はしない。
- この検証はC8の対象Unitとemitに限る。全22ファイルのCritical DB Gate、対象Taskの正式受入、旧セッションの受入状態を成功扱いにしない。
