# AWOP-10-35 実行Summary

- Worker: Coordinator
- Attempt: 継続作業・局所検証の照合
- Outcome: partial
- Execution Repository: control-plane / web / runner / spec
- Updated At: 2026-10-24T22:44:00Z

## 実行結果

リファクタリング全体は未完了。前回記録以降、Control Plane の Artifact エラーを native Error の生成関数と識別関数へ移行した実差分を確認した。コンストラクタ相当の実装、prototype 操作、関連する生成・判定の利用箇所を10ファイルで整理した。別の ArtifactRepository、Storage、Cleanup の生成処理まで完了したという意味ではない。

今回の継続では、ArtifactRepository 本体に残るクラス相当の実装について、既存の生成関数へ統合する4ファイルの変更案を一時領域で作成し、厳密な型検査を通した。15か所の生成呼び出し、12個の操作、専用トランザクションを渡す経路を照合し、実装担当へ割り当てた。変更案の型検査は、実装後のテストや実DB検証を代替しない。

Web に残る4種類のアプリケーション Error クラスも、所有する3ファイルと全利用箇所を特定した。関連するUI・テストを含む9ファイルの移行を準備している。

## 変更Path

- control-plane: `src/control-server/persistence/artifact-repository-errors.ts` と関連する9ファイル。詳細は該当実行記録を参照。
- Coordinator の一時的な変更案・検証記録は共通基盤内に保持。製品Sourceへの適用とは区別する。
- このSummary以外に、今回Coordinatorが直接適用した製品Source変更はない。

## 検証

- Artifact Error 移行: 元のユニット38件を維持し、生成・識別APIの境界確認3件を追加。修正後41件、既存のモック負荷5件が成功、skip 0。元の38件と新API向け3件の比較対象は区別した。
- エラーの生成264ケース、既存の失敗ヘルパー199ケース、元のアサーション603個、利用側の逆変換、現在Sourceとの対応を確認した。
- 変更対象を含む厳密な型検査、Lint、差分検査を確認した。負荷テスト全体の型検査には、別件のSafety設定不足によるTS2739が残っており、成功とは扱っていない。
- ArtifactRepository の新たな関数化案: 実際の4ファイルを基にした一時領域で、厳密な型検査が成功。動作テストと実DB検証は未実施。

## Findings

- Safety 負荷テストは、現在のB09で定める永続受領に対して古い503期待値を保持している。単にキュー処理の設定を外す案では、safe-stopのLease解放が直ちに実行されるため不適切と確認した。
- 既存の公開Factoryを組み合わせ、認証済みキュー経由の受領を保ちながら手動ディスパッチを測定する構成は、一時領域の負荷テスト全体で型検査が通っている。受入条件と実DB検証の分担は追加照合中で、Sourceへの修正はまだ適用していない。
- CIのRelease入力・秘密ファイルの後始末の局所修正と、その比較証拠は前回記録から継続して保持している。正式受入の保留は実装・検証結果と分けて管理している。

## Follow-up

- 割り当て済みArtifactRepository関数化の実差分、既存テスト、トランザクションの対応を確認する。
- Webの残存Errorクラスと、各Repositoryの残存クラス相当実装・複雑な判断を順次修正する。薄い中継ファイルを増やさない。
- Safety負荷テストの受入条件を照合して修正し、専用Test DBで受領・再送・safe-stop・失効・後始末を確認する。モック成功で置き換えない。
- 未解消のDB失敗、全体回帰、Runner Native／未署名DMG、Web build／UI確認、CI負荷比較を最終Sourceに対応させる。過去Snapshotの成功を最終成功として流用しない。
- Commit、Push、PR作成、Deploy、署名、公証、公開は行っていない。
