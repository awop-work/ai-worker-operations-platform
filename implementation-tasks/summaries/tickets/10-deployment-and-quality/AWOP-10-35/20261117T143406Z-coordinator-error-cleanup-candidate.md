# 未使用パーサーとエラー名の整理案

- Worker: coordinator、slot-1、slot-2（調査）
- Outcome: candidate verified in isolation; not applied
- Execution Repository: control-plane
- Updated At: 2026-11-17T14:34:06Z

## 内容

- `parseCancelReviewDigest` は既存のdigest判定へ渡すだけで、登録された4つのApplication Repositoryと関連仕様内に参照が見つからなかった。Control Planeは非公開packageである。別の処理が使うdigest判定本体とTask IDパーサーは残す。
- Claim Reservationのadmissionエラーは、最終的に使う名前を最初の代入位置で一度だけ設定する案とした。単純に先の代入を消すとプロパティの並びが変わるため、元の挿入位置を保持する。2種類の発行元識別は残す。

## 候補の検証

- 候補のテストコンパイルとimport書き換え、対象2ファイルのLintが成功した。既存の関連テストは69件すべて成功し、fail／skip／cancel／todoは0。共通TAPガードも成功した。
- 変更前後のadmissionエラーを6条件で比較し、nameとstackの先頭、own propertyの順序・属性、2種類の発行元識別、入力getterの読み取り順およびgetter例外が一致した。比較用TypeScriptの型検査も成功した。
- Control Planeのソース・DB定義・テスト・スクリプト・CI設定の現行入力 `0a3f6927abd07c3c416ead313fd5f692ecbf002160af46f27b5b67bbf10939d9` と候補を照合し、対象2ファイル以外の一致を確認した。候補入力は `a60ab77f633922cd4e30b92db645c9fbd56b517572b21e420e56757550d80857`。

## 留保

- 候補は製品Repositoryへ適用していない。調査レビューは残りの呼び出し元の精査が未完了と報告しており、正式受入とは扱わない。
