
import { IsEnum, IsOptional } from 'class-validator';
import { PageOptionsDto } from 'src/common/dtos/respones.dto';
import { BookingStatus } from 'src/common/helpers/enum';


export class QueryBookingDto extends PageOptionsDto {
    @IsOptional()
    @IsEnum(BookingStatus)
    readonly status?: BookingStatus;
}