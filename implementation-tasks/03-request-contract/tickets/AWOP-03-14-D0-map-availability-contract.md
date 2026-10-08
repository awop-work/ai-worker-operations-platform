# AWOP-03-14-D0: マップ未提供理由の契約

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：AWOP-03-14
- 対応AC：該当なし
- 依存：AWOP-03-13

## 目的

未提供理由を安全なoptional Metadataで伝え、既存Context 3の読込を維持する。

## Write Scope

- `common/repository-scope-assessment.ts`
- `tests/repository-scope-assessment.test.ts`

## 受け入れ条件

- [x] 親設計のoptionalな3理由をMap ID nullの場合だけ受け入れ、不明値・getter・余計なfield・矛盾を拒否する。
- [x] 旧DTO、資源guard、秘密・Path・参照検証を維持する。

## 検証

- [x] 関連Protocol Test、型検査、Build、差分確認。
