# AWOP-05-01-P1 process group 停止 Spike

## 結論

Node.js の `detached: true` で AI CLI または Repository 由来 Command を専用 process group の leader として起動し、leader PID を group handle として負の PID へ `SIGTERM` を送る方式は、実 macOS 上で成立した。猶予内に group が消えない場合は同じ group へ `SIGKILL` を送り、group 全体が消えたことを確認する。

ただし、`setsid()` 相当の detach を行う daemon は元の group から逃げる。既知の descendant が残った場合は警告だけで成功にせず `RELEASE_BLOCKER` と判定し、追跡した別 group を停止してから安全停止とする。追跡できない descendant を成功条件から除外してはならない。

この結果は P1 の実現可能性を示す Spike であり、Production Runner、常駐 Supervisor、File／Network／Resource 隔離、Checkpoint、配布・署名の方式を実装または確定するものではない。

## 再実行

```sh
npm run spike:awop-05-01-process-control
npm run test:spikes
```

最小 Spike は command path を固定せず、合成 Node command を専用 group で起動して停止する。統合テストは SIGTERM を無視する親、同じ group の孫、detach した daemon を合成し、実際の AI CLI、Repository、外部通信、利用者データは使わない。

## 検証環境と方式

- 検証環境：macOS 26.0.1（Darwin）、同一ユーザーで実行。Node.js 22.12.0 で検証したが、Repository の package engine は Node.js `>=24.14.0 <25` であるため、対応 Node.js での再検証を後続に残す。
- 必要権限：自分が起動した process group の signal には root 権限を要求しない。別ユーザーまたは権限外 group への signal が `EPERM` になった場合は `RELEASE_BLOCKER` とし、親 process だけを fallback で停止しない。
- group 判定：Node.js の `detached: true` と `process.kill(-leaderPid, signal)` を使う。`process.kill(-leaderPid, 0)` で group 全体の存在を poll し、元の ChildProcess の exit だけを成功条件にしない。
- AWOP-13-04 再利用：既存 Spike の `detached` 起動、負の PID による group signal、SIGTERM 猶予、SIGKILL 強制停止、group 終了確認という停止手順を引き継いだ。P1 では未検証だった孫 process と detach escape の否定試験を追加した。

## 実行結果

| ケース | 結果 | 判定根拠 |
| --- | --- | --- |
| 最小 command の専用 group 起動 | PASS | leader PID の group が存在し、SIGTERM 猶予後に SIGKILL で group が消えた。 |
| SIGTERM を無視する親 | PASS | 80 ms の試験猶予後に SIGKILL へ移行し、親 process と group の消滅を確認した。 |
| SIGTERM を無視する孫 process | PASS | 親と同じ group の孫を作り、親の exit だけではなく group 消滅と孫 PID の終了を確認した。 |
| detach した daemon | `RELEASE_BLOCKER` を再現 | 元 group は停止できたが、別 group の daemon は残った。既知 descendant の残存を blocker とし、daemon group を明示停止した後に cleanup が成立した。 |

全テストの cleanup では合成 fixture が記録した親、孫、daemon の PID を同一ユーザーの所有範囲で停止し、一時 fixture を削除する。PID の値や一時 Path は結果として出力・Summaryへ記録しない。

## 停止判定の契約

`stopProcessGroup(leaderPid, { graceMs, forceMs })` は次の順序で動く。

1. leader PID を process-group handle として検証する。
2. `-leaderPid` へ `SIGTERM` を送り、group 全体が猶予内に消えるか poll する。
3. 残っていれば同じ `-leaderPid` へ `SIGKILL` を送り、強制停止の観測窓で再度 group 全体を確認する。
4. signal 権限エラー、group の強制停止失敗、または追跡済み descendant の残存を `RELEASE_BLOCKER` として返す。

元の parent だけを `child.kill()` する fallback は持たない。これにより、停止したように見える親の下へ孫が残る状態を成功にしない。detach した process は別 group handle を保存して同じ判定を適用する。未知の daemon を検出できない構成は安全停止とみなさず、Runner の受領を disabled にするか Release blocker とする。

## 制約と未検証範囲

- macOS 26.0.1 以外の macOS 版、異なる Node.js の supported engine、権限外 process、root／別ユーザー境界は未検証である。
- Node.js の `detached` child による setsid 相当の group escape は再現したが、double-fork、launchd、daemon が外部 supervisor に再親子付けされる全方式は未検証である。
- 実 AI CLI、shell wrapper、Repository 由来の実 command、SIGSTOP／kernel の uninterruptible wait、crash、resource 制限、File／Network／Credential 境界は対象外である。
- P1 の短い猶予値は停止機構の試験値であり、要件 8.4 の 30 秒や B-08 の最終値を確定しない。Checkpoint 保存と停止開始の順序は AWOP-05-09 で接続する。
- group の signal は同一ユーザーが所有する process に限定して成立する。macOS の OS sandbox、egress、Memory、File Descriptor、署名・配布が成立することはこの Spike から推測しない。

## 後続 Ticket への引継ぎ

- `AWOP-05-08`：Runner 内部で command ごとの group leader、生成した descendant、detach group を追跡し、group 停止・残存検査・`EPERM`／未検証時 disabled を実装する。P1 の関数をそのまま Production API に昇格させず、Runner の認可境界と接続する。
- `AWOP-05-09`：Cancel、Timeout、Lease 失効時の Checkpoint 保存、SIGTERM 猶予、SIGKILL、再接続照合へ停止判定を接続する。停止完了が確認できない旧 Execution は再開しない。
- `AWOP-05-01-P5`：daemon escape、権限エラー、対応 OS／Node.js 版、必要な受領 disabled 条件を ADR と Release 判定へ反映する。未検証範囲を警告だけで通過させない。
