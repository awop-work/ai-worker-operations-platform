# 旧TypeScript版のRepositoryファイルサイズ検査記録

旧TypeScript版でGit管理対象の通常ファイルを検査していた記録です。当時の `npm run check:file-size` はRust移行後のControl Planeの検証コマンドから外れています。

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
