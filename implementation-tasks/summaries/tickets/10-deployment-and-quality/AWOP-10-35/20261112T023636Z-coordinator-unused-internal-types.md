# 未使用の内部型・別名の整理

- 4 RepositoryのSource、Test、設定、Documentと正本要件を照合し、Control Planeの内部型など50件とRunnerの内部別名5件を削除した。別名だけが使っていた型importも除去した。公開Protocolの入口・契約は変更していない。
- Control PlaneとRunnerの製品・テストTypeScript型検査が、反映したSourceと同一の隔離コピーで成功した。Control Planeの対象ESLintは既存状態から新しい診断を増やさず成功した。反映後、対象42ファイルの一致と両Repositoryの`git diff --check`を確認した。
- 当初のControl Plane製品型検査は隔離コピーにNext.js生成型がなかったためNode型を解決できず失敗した。現行の生成型を同じコピーへ揃えた再実行は成功した。実DB・Browserなどの横断検証は最終段階に残る。
