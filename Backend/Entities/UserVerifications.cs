namespace Backend.Entities;

public abstract class UserVerification
{
  public int UserId { get; set; }
  public User User { get; set; } = null!;
  public int? GrantedById { get; set; }
  public User? GrantedBy { get; set; }
  public DateTime GrantedAt { get; set; }
}

public class UserGuitarVerification : UserVerification
{
  public int GuitarId { get; set; }
  public Guitar Guitar { get; set; } = null!;
}

public class UserBrandVerification : UserVerification
{
  public int BrandId { get; set; }
  public Brand Brand { get; set; } = null!;
  public bool Extended { get; set; }
}

public class UserLuthierVerification : UserVerification
{
  public int LuthierId { get; set; }
  public Luthier Luthier { get; set; } = null!;
  public bool Extended { get; set; }
}

public class UserGuitaristVerification : UserVerification
{
  public int GuitaristId { get; set; }
  public Guitarist Guitarist { get; set; } = null!;
  public bool LinkedAccount { get; set; }
  public bool OrdinaryGrant { get; set; } = true;
}
