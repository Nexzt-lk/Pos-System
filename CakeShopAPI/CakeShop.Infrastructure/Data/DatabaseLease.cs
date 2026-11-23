namespace CakeShop.Infrastructure.Data;
public sealed class DatabaseLease : IDisposable
{
    private readonly string _path;
    private readonly string _token = Guid.NewGuid().ToString("N");
    public DatabaseLease(string databasePath)
    {
        _path=databasePath+".owner";
        try { using var stream=new FileStream(_path,FileMode.CreateNew,FileAccess.Write,FileShare.Read);using var writer=new StreamWriter(stream);writer.Write(_token); }
        catch(IOException error){throw new InvalidOperationException("Database owned by another process. Stop it first. After a crash, verify both applications are stopped before removing the .owner file.",error);}
    }
    public void Dispose(){if(File.Exists(_path)&&File.ReadAllText(_path)==_token)File.Delete(_path);}
}
