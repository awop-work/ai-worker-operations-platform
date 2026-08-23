# Repositoryファイルサイズ検査

Repositoryへ大きな通常ファイルが追加されたことを早期に確認するため、Git管理対象のファイルメタデータだけを検査する。

## 実行方法

単独で検査する場合は次を実行する。

```sh
npm run check:file-size
```

通常のローカル検証にも組み込まれているため、他の品質検査と一緒に実行する場合は次を使う。

```sh
npm run check
```

開発者はPull Requestを作成する前に単独Commandまたは`npm run check`で確認する。定期的なRepository衛生確認を行うCIまたは開発用Jobでは、同じ`npm run check:file-size`を実行する。外部通知サービスや追加のCI設定はこの検査の対象にしない。

## 判定と出力

サイズは1024の倍数で計算する。

| 実サイズ | 判定 | 終了Code |
| --- | --- | ---: |
| 128 KiB以下（131072 bytes以下） | `OK`（出力なし） | 0 |
| 128 KiB超、512 KiB以下 | `WARN` | 0 |
| 512 KiB超 | `FAIL` | 1 |
| メタデータの読取失敗 | `ERROR` | 1 |

警告・失敗・読取エラーは、次の固定形式で1行ずつ出力する。ファイル本文は読み取らず、Repository相対Path、実サイズ（bytes）、判定だけを扱う。

```text
status=WARN\tbytes=実サイズ\tpath="Repository相対Path"
```

読取エラーでは実サイズを`-`とする。警告は既存の正当な大容量ファイルを自動変更せず、分割・除外・形式変更を検討する候補として扱う。失敗は新しい大容量ファイルの追加を止める。

## 対象と除外

対象Pathは`git ls-files --cached -z`で取得し、未追跡ファイルを混ぜない。各Pathに対して`lstat`で通常ファイルだけを確認するため、Directory、Symbolic Link、Submoduleなどの非通常ファイルは判定しない。Path集合は重複を除いてRepository相対Path順に並べ、同じ作業ツリーでは同じ結果になるようにする。

次のDirectory名を含むPathは、Git管理対象であっても生成物・依存・Cacheとして明示的に除外する。

- `.git`
- `node_modules`
- `.next`
- `dist`
- `coverage`
- `build`
- `out`
- `.cache`
- `.turbo`
- `.parcel-cache`

これらの未追跡ファイルは、Gitの管理対象一覧に含まれないことによっても除外される。除外されたファイルの本文やサイズは読み取らない。

## しきい値の変更

しきい値を変更する場合は、`scripts/quality/check-file-sizes.ts`、`tests/unit/file-size-check.test.ts`、この手順を同じ変更で更新する。実行時は`npm run check:file-size`がBuild済み`dist/repository-maintenance/scripts/quality/check-file-sizes.js`を使う。既存ファイルの削除・分割・圧縮やGit履歴の書換えは、この検査から自動では行わない。
