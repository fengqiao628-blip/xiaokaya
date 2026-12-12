"""Build two independent ZIPs; never include user profiles, backups or private music."""
from pathlib import Path
import argparse, hashlib, json, zipfile, shutil, subprocess

ROOT=Path(__file__).resolve().parent.parent
VERSION='0.10.38'
EXPECTED='494c7c924b0c1e317ab01b959ca614485351dfa7b5d3b3f90355be826053f12b'
INSTALLER=f'Xiaokaoya-Setup-{VERSION}-x64.exe'
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for c in iter(lambda:f.read(8*1024**2),b''): h.update(c)
    return h.hexdigest()

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--out',required=True);args=parser.parse_args()
    out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True)
    source=ROOT/'release'/INSTALLER
    assert sha(source)==EXPECTED,'Unexpected installer'
    paths=[out/f'小考鸭-给妹妹-第{i}包.zip' for i in (1,2)]
    assert not any(p.exists() for p in paths),'Refusing to replace existing delivery ZIPs'
    cmd=rf'''@echo off
setlocal
cd /d "%~dp0"
if not exist "payload\setup.part01" goto missing
if not exist "payload\setup.part02" goto missing
if exist "{INSTALLER}" goto check
echo Rebuilding Xiaokaoya installer. Please wait...
copy /b "payload\setup.part01"+"payload\setup.part02" "{INSTALLER}" >nul
if errorlevel 1 goto failed
:check
echo Checking installer SHA256...
certutil -hashfile "{INSTALLER}" SHA256 | find /i "{EXPECTED}" >nul
if errorlevel 1 goto failed
echo Verification OK.
if /i "%~1"=="verify" exit /b 0
start "" /wait "%~dp0{INSTALLER}"
exit /b %errorlevel%
:missing
echo Missing files. Extract BOTH ZIPs into the SAME folder first.
if /i "%~1"=="verify" exit /b 2
pause
exit /b 2
:failed
echo Verification failed. Please extract both original ZIPs again into a NEW folder.
if /i "%~1"=="verify" exit /b 3
pause
exit /b 3
'''.replace('\n','\r\n')
    readme='''小考鸭 0.10.38 · 给妹妹的首次使用版

请在Windows 64位电脑微信上接收两个ZIP。
1. 把“第1包”和“第2包”分别解压到同一个目标文件夹，合并其中的“小考鸭”文件夹。
2. 确认“小考鸭”内有：开始安装.cmd、payload文件夹（含part01和part02）、使用手册。
3. 双击“开始安装.cmd”，等待合并与校验后，按安装器提示安装。
4. 从桌面“小考鸭”打开，按PDF手册选择备考科目，开始使用。

请预留至少6GB空余空间；不要在压缩包预览窗口中直接运行脚本。
安装包不含旧测试存档和私人音乐。首次安装为空白资料；更新已使用的电脑会保留该电脑资料。
完成安装后可删除传输ZIP及其解压文件；请保留自己后续导出的完整JSON备份。
程序学习数据不会自动同步到GitHub，每周请另存一次完整JSON。
'''
    with source.open('rb') as src:
        for i,p in enumerate(paths):
            with zipfile.ZipFile(p,'x',compression=zipfile.ZIP_STORED,allowZip64=True) as z:
                if i==0:
                    z.writestr('小考鸭/开始安装.cmd',cmd.encode('ascii'))
                    z.writestr('小考鸭/先读我.txt',readme.encode('utf-8-sig'))
                    for ext in ('pdf','txt'):
                        z.write(ROOT/f'output/pdf/小考鸭-简明使用手册.{ext}',f'小考鸭/小考鸭-简明使用手册.{ext}')
                remain=700*1024**2 if i==0 else source.stat().st_size-700*1024**2
                with z.open(f'小考鸭/payload/setup.part0{i+1}','w',force_zip64=True) as dst:
                    while remain:
                        chunk=src.read(min(8*1024**2,remain));assert chunk,'Installer truncated';dst.write(chunk);remain-=len(chunk)
            print(json.dumps({'zip':str(p),'bytes':p.stat().st_size},ensure_ascii=True),flush=True)
    check=out/'解压与安装器校验';check.mkdir(exist_ok=False)
    for p in paths:
        with zipfile.ZipFile(p) as z:
            assert z.testzip() is None
            assert all(n.startswith('小考鸭/') and '..' not in Path(n).parts for n in z.namelist())
            assert not any(n.lower().endswith(('.mp3','.json','.leveldb')) for n in z.namelist())
            z.extractall(check)
    helper=check/'小考鸭/开始安装.cmd'
    result=subprocess.run(['cmd.exe','/d','/c','call',str(helper),'verify'],capture_output=True)
    assert result.returncode==0,result.stdout.decode(errors='replace')+result.stderr.decode(errors='replace')
    assert sha(helper.parent/INSTALLER)==EXPECTED
    report={'version':VERSION,'installerSha256':EXPECTED,'zipCrcVerified':True,'actualCmdMergeVerified':True,'noUserProfile':True,'noPrivateMusic':True,'packages':[{'path':str(p),'bytes':p.stat().st_size,'sha256':sha(p)} for p in paths]}
    (out/'交付校验.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(report,ensure_ascii=True,indent=2),flush=True)

if __name__=='__main__':main()
